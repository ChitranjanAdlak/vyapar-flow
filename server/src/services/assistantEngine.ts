import { prisma } from '../lib/prisma.js';
import type { Language } from '../types/assistant.js';

export type AssistantActionType =
  | 'add_delivery'
  | 'add_payment'
  | 'add_customer'
  | 'add_driver_trip'
  | 'add_driver_payment'
  | 'update_market_rate'
  | 'delete_customer';

export interface ProposedAction {
  id: string;
  type: AssistantActionType;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  impactLinesEn: string[];
  impactLinesHi: string[];
  riskLevel: 'normal' | 'high';
  payload: Record<string, unknown>;
}

export interface AssistantResponse {
  reply: string;
  proposedAction?: ProposedAction;
  navigationLink?: { labelEn: string; labelHi: string; to: string };
}

function fmtINR(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findMatchingCustomer<T extends { id: string; name: string; code: string; villageCity: string }>(
  text: string,
  customers: T[]
): T | undefined {
  const norm = normalize(text);
  // Check exact code first
  const byCode = customers.find((c) => norm.includes(c.code.toLowerCase()));
  if (byCode) return byCode;

  // Score by matching tokens from customer name
  let best: { item: T; score: number } | undefined;
  for (const c of customers) {
    const tokens = normalize(c.name)
      .split(' ')
      .filter((t) => t.length >= 3);
    let score = 0;
    for (const tok of tokens) {
      if (norm.includes(tok)) score += tok.length;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { item: c, score };
    }
  }
  return best?.item;
}

function findMatchingDriver<T extends { id: string; name: string; code: string; vehicleNumber: string }>(
  text: string,
  drivers: T[]
): T | undefined {
  const norm = normalize(text);
  const byCode = drivers.find(
    (d) =>
      norm.includes(d.code.toLowerCase()) ||
      norm.includes(normalize(d.vehicleNumber))
  );
  if (byCode) return byCode;

  let best: { item: T; score: number } | undefined;
  for (const d of drivers) {
    const tokens = normalize(d.name)
      .split(' ')
      .filter((t) => t.length >= 3);
    let score = 0;
    for (const tok of tokens) {
      if (norm.includes(tok)) score += tok.length;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { item: d, score };
    }
  }
  return best?.item;
}

function extractNumbers(text: string): number[] {
  const matches = text.replace(/,/g, '').match(/\d+(\.\d+)?/g);
  return matches ? matches.map(Number).filter((n) => Number.isFinite(n)) : [];
}

function detectPaymentMode(text: string): 'cash' | 'upi' | 'bank_transfer' | 'other' {
  const lower = text.toLowerCase();
  if (lower.includes('upi') || lower.includes('gpay') || lower.includes('phonepe') || lower.includes('paytm')) {
    return 'upi';
  }
  if (lower.includes('bank') || lower.includes('neft') || lower.includes('rtgs') || lower.includes('imps') || lower.includes('transfer')) {
    return 'bank_transfer';
  }
  if (lower.includes('cash') || lower.includes('nakad') || lower.includes('नकद')) {
    return 'cash';
  }
  return 'cash';
}

export async function processAssistantMessage(
  message: string,
  language: Language,
  userId: string
): Promise<AssistantResponse> {
  const [
    customers,
    deliveries,
    payments,
    drivers,
    driverTrips,
    driverPayments,
    settings,
  ] = await Promise.all([
    prisma.customer.findMany({ where: { userId } }),
    prisma.delivery.findMany({ where: { userId }, orderBy: { deliveryDate: 'desc' } }),
    prisma.payment.findMany({ where: { userId }, orderBy: { paymentDate: 'desc' } }),
    prisma.driver.findMany({ where: { userId } }),
    prisma.driverTrip.findMany({ where: { userId }, orderBy: { tripDate: 'desc' } }),
    prisma.driverPayment.findMany({ where: { userId }, orderBy: { paymentDate: 'desc' } }),
    prisma.businessSettings.findUnique({ where: { userId } }),
  ]);

  // Compute rich customer stats
  const customerStats = customers.map((c) => {
    const custDel = deliveries.filter((d) => d.customerId === c.id);
    const custPay = payments.filter((p) => p.customerId === c.id);
    const totalKg = custDel.reduce((s, d) => s + d.quantityKg, 0);
    const totalBilled = custDel.reduce((s, d) => s + d.totalAmount, 0);
    const totalPaid = custPay.reduce((s, p) => s + p.amount, 0);
    return {
      ...c,
      totalDeliveries: custDel.length,
      totalKg,
      totalBilled,
      totalPaid,
      balance: totalBilled - totalPaid,
      latestDelivery: custDel[0],
      latestPayment: custPay[0],
    };
  });

  // Compute driver stats
  const driverStats = drivers.map((d) => {
    const dTrips = driverTrips.filter((t) => t.driverId === d.id);
    const dPays = driverPayments.filter((p) => p.driverId === d.id);
    const totalEarned = dTrips.reduce((s, t) => s + t.totalPayable, 0);
    const totalPaid = dPays.reduce((s, p) => s + p.amount, 0);
    return {
      ...d,
      totalTrips: dTrips.length,
      totalKg: dTrips.reduce((s, t) => s + t.loadWeightKg, 0),
      totalEarned,
      totalPaid,
      balance: totalEarned - totalPaid,
      latestTrip: dTrips[0],
    };
  });

  const totalSales = deliveries.reduce((s, d) => s + d.totalAmount, 0);
  const totalKgDelivered = deliveries.reduce((s, d) => s + d.quantityKg, 0);
  const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
  const totalCustomerOutstanding = customerStats.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const totalDriverPayable = driverTrips.reduce((s, t) => s + t.totalPayable, 0);
  const totalDriverPaid = driverPayments.reduce((s, p) => s + p.amount, 0);
  const totalDriverDue = totalDriverPayable - totalDriverPaid;

  const isHi = language === 'hi' || /[\u0900-\u097f]/.test(message);
  const lower = message.toLowerCase();
  const matchedCustomer = findMatchingCustomer(message, customerStats);
  const matchedDriver = findMatchingDriver(message, driverStats);

  // Optional Gemini API upgrade if GEMINI_API_KEY is configured in server/.env
  if (process.env.GEMINI_API_KEY) {
    try {
      const geminiResult = await tryGeminiAssistant({
        apiKey: process.env.GEMINI_API_KEY,
        message,
        isHi,
        summary: {
          businessName: settings?.businessName ?? 'Shree Pashu Aahar Kendra',
          defaultMarketRatePerKg: settings?.defaultMarketRatePerKg ?? 26,
          upiId: settings?.upiId ?? '',
          totalCustomers: customers.length,
          totalDeliveries: deliveries.length,
          totalKgDelivered,
          totalSales,
          totalCollected,
          totalCustomerOutstanding,
          totalDrivers: drivers.length,
          totalTrips: driverTrips.length,
          totalDriverDue,
        },
        customers: customerStats.map((c) => ({
          id: c.id,
          code: c.code,
          name: c.name,
          villageCity: c.villageCity,
          mobile: c.mobile,
          totalKg: c.totalKg,
          totalBilled: c.totalBilled,
          totalPaid: c.totalPaid,
          balance: c.balance,
        })),
        drivers: driverStats.map((d) => ({
          id: d.id,
          code: d.code,
          name: d.name,
          vehicleNumber: d.vehicleNumber,
          totalTrips: d.totalTrips,
          totalEarned: d.totalEarned,
          totalPaid: d.totalPaid,
          balance: d.balance,
        })),
      });
      if (geminiResult) return geminiResult;
    } catch {
      // gracefully fall through to deterministic engine
    }
  }

  // ------------------------------------------------------------------
  // 1. ACTION INTENTS (Always return a ProposedAction requiring 2-step permission)
  // ------------------------------------------------------------------

  // A. Update Market Rate
  if (
    (lower.includes('market rate') || lower.includes('bhav') || lower.includes('भाव') || lower.includes('rate')) &&
    (lower.includes('update') || lower.includes('change') || lower.includes('set') || lower.includes('kar') || lower.includes('कर') || lower.includes('बदल'))
  ) {
    const nums = extractNumbers(message);
    const nextRate = nums.find((n) => n >= 5 && n <= 500);
    if (!nextRate) {
      return {
        reply: isHi
          ? `कृपया नया बाजार भाव (₹/किग्रा) बताएं — जैसे: "Market rate ₹28 कर दो"। अभी डिफ़ॉल्ट भाव ₹${settings?.defaultMarketRatePerKg ?? 26}/किग्रा है।`
          : `Please specify the new market rate (₹/KG), for example: "Set market rate to 28". Current rate is ₹${settings?.defaultMarketRatePerKg ?? 26}/KG.`,
      };
    }

    const oldRate = settings?.defaultMarketRatePerKg ?? 26;
    return {
      reply: isHi
        ? `मैंने डिफ़ॉल्ट बाजार भाव ₹${oldRate}/किग्रा से बदलकर ₹${nextRate}/किग्रा करने का प्रस्ताव तैयार किया है। इसे लागू करने के लिए कृपया नीचे दोनों चरणों की अनुमति (Double Permission) दें।`
        : `I have prepared the update to change the default market rate from ₹${oldRate}/KG to ₹${nextRate}/KG. Please approve both permission steps below to apply this change.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'update_market_rate',
        titleEn: 'Update Default Market Rate',
        titleHi: 'डिफ़ॉल्ट बाजार भाव बदलें',
        summaryEn: `Change default market rate from ₹${oldRate}/KG to ₹${nextRate}/KG (historical bills stay unchanged).`,
        summaryHi: `डिफ़ॉल्ट बाजार भाव ₹${oldRate}/किग्रा से ₹${nextRate}/किग्रा करें (पुराने बिल सुरक्षित रहेंगे)।`,
        impactLinesEn: [
          `Current Market Rate: ₹${oldRate}/KG`,
          `New Market Rate: ₹${nextRate}/KG`,
          `Applies automatically to future deliveries`,
        ],
        impactLinesHi: [
          `वर्तमान बाजार भाव: ₹${oldRate}/किग्रा`,
          `नया बाजार भाव: ₹${nextRate}/किग्रा`,
          `यह केवल नई डिलीवरी पर स्वतः लागू होगा`,
        ],
        riskLevel: 'normal',
        payload: { rate: nextRate },
      },
    };
  }

  // B. Delete Customer (High Risk)
  if (
    (lower.includes('delete') || lower.includes('remove') || lower.includes('हटा')) &&
    matchedCustomer
  ) {
    return {
      reply: isHi
        ? `चेतावनी: आप ग्राहक "${matchedCustomer.name}" (${matchedCustomer.code}) को हटाना चाहते हैं। यह उच्च-जोखिम कार्रवाई है — कृपया नीचे 2-चरणीय अनुमति (Double Permission) की पुष्टि करें।`
        : `Warning: You requested to delete customer "${matchedCustomer.name}" (${matchedCustomer.code}). Because this removes linked deliveries and payments, please verify both permission steps below.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'delete_customer',
        titleEn: `Delete Customer: ${matchedCustomer.name}`,
        titleHi: `ग्राहक हटाएं: ${matchedCustomer.name}`,
        summaryEn: `Permanently delete ${matchedCustomer.name} (${matchedCustomer.code}) and their ${matchedCustomer.totalDeliveries} deliveries.`,
        summaryHi: `${matchedCustomer.name} (${matchedCustomer.code}) और उनकी ${matchedCustomer.totalDeliveries} डिलीवरी स्थायी रूप से हटाएं।`,
        impactLinesEn: [
          `Customer: ${matchedCustomer.name}`,
          `Outstanding Balance: ${fmtINR(matchedCustomer.balance)}`,
          `Action cannot be undone`,
        ],
        impactLinesHi: [
          `ग्राहक: ${matchedCustomer.name}`,
          `शेष बकाया: ${fmtINR(matchedCustomer.balance)}`,
          `यह कार्रवाई वापस नहीं हो सकती`,
        ],
        riskLevel: 'high',
        payload: { customerId: matchedCustomer.id },
      },
    };
  }

  // C. Add Driver Trip
  if (
    (lower.includes('trip') || lower.includes('ट्रिप') || lower.includes('bhada') || lower.includes('भाड़ा')) &&
    (lower.includes('add') || lower.includes('record') || lower.includes('create') || lower.includes('jodo') || lower.includes('जोड़') || lower.includes('लगा') || lower.includes('karo'))
  ) {
    if (!matchedDriver) {
      return {
        reply: isHi
          ? `कृपया ड्राइवर का नाम बताएं (जैसे: ${driverStats.map((d) => d.name.split(' ')[0]).join(', ')})। उदाहरण: "Mohan Singh ki Amla trip add karo 500 kg fare 1400"`
          : `Please mention which driver this trip is for (e.g. ${driverStats.map((d) => d.name.split(' ')[0]).join(', ')}). Example: "Add trip for Mohan Singh to Amla 500 kg fare 1400".`,
      };
    }

    const kgMatch = message.match(/(\d+(?:\.\d+)?)\s*(?:kg|किग्रा)/i);
    const loadWeightKg = kgMatch ? Number(kgMatch[1]) : 500;
    const nums = extractNumbers(message.replace(/(\d+(?:\.\d+)?)\s*(?:kg|किग्रा)/i, ''));
    const tripFare = nums.find((n) => n >= 100) ?? matchedDriver.defaultTripFare;
    const places = ['Betul', 'Amla', 'Shahpur', 'Multai', 'Chicholi', 'Bhainsdehi'];
    const foundPlace = places.find((p) => lower.includes(p.toLowerCase())) ?? 'Amla';

    return {
      reply: isHi
        ? `${matchedDriver.name} (${matchedDriver.vehicleNumber}) के लिए नई ट्रिप का प्रस्ताव तैयार है। डेटाबेस में सहेजने के लिए कृपया दोनों अनुमतियाँ (Double Permission) दें।`
        : `I have prepared a new trip entry for ${matchedDriver.name} (${matchedDriver.vehicleNumber}). Please grant both permission steps below to save it.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'add_driver_trip',
        titleEn: `Add Driver Trip — ${matchedDriver.name}`,
        titleHi: `ड्राइवर ट्रिप जोड़ें — ${matchedDriver.name}`,
        summaryEn: `Record trip Betul Mandi → ${foundPlace} (${loadWeightKg} KG) with fare ${fmtINR(tripFare)}.`,
        summaryHi: `बैतूल मंडी → ${foundPlace} (${loadWeightKg} किग्रा) की ट्रिप ${fmtINR(tripFare)} भाड़े के साथ दर्ज करें।`,
        impactLinesEn: [
          `Driver: ${matchedDriver.name} (${matchedDriver.vehicleNumber})`,
          `Route: Betul Mandi → ${foundPlace} • Load: ${loadWeightKg} KG`,
          `Trip Payable: ${fmtINR(tripFare)} (New Due: ${fmtINR(matchedDriver.balance + tripFare)})`,
        ],
        impactLinesHi: [
          `ड्राइवर: ${matchedDriver.name} (${matchedDriver.vehicleNumber})`,
          `रूट: बैतूल मंडी → ${foundPlace} • वजन: ${loadWeightKg} किग्रा`,
          `कुल देय: ${fmtINR(tripFare)} (नया बकाया: ${fmtINR(matchedDriver.balance + tripFare)})`,
        ],
        riskLevel: 'normal',
        payload: {
          driverId: matchedDriver.id,
          tripDate: new Date().toISOString().slice(0, 10),
          fromPlace: 'Betul Mandi',
          toPlace: foundPlace,
          loadWeightKg,
          tripFare,
          routeExpense: 0,
          remarks: 'Added via AI Assistant',
        },
      },
    };
  }

  // D. Pay Driver
  if (
    matchedDriver &&
    (lower.includes('pay') || lower.includes('payment') || lower.includes('bhugtan') || lower.includes('भुगतान') || lower.includes('paisa') || lower.includes('दे') || lower.includes('jama'))
  ) {
    const nums = extractNumbers(message);
    const amount = nums.find((n) => n > 0) ?? (matchedDriver.balance > 0 ? matchedDriver.balance : 0);
    if (!amount) {
      return {
        reply: isHi
          ? `${matchedDriver.name} का वर्तमान बकाया ${fmtINR(matchedDriver.balance)} है। कृपया भुगतान राशि बताएं (जैसे: "${matchedDriver.name.split(' ')[0]} ko 1000 UPI se pay karo")।`
          : `${matchedDriver.name} currently has ${fmtINR(matchedDriver.balance)} due. Please specify the payment amount (e.g. "Pay ${matchedDriver.name.split(' ')[0]} 1000 via UPI").`,
      };
    }

    const mode = detectPaymentMode(message);
    const remaining = matchedDriver.balance - amount;

    return {
      reply: isHi
        ? `${matchedDriver.name} को ${fmtINR(amount)} (${mode.toUpperCase()}) के भुगतान का प्रस्ताव तैयार है। सहेजने के लिए कृपया दोनों चरणों की अनुमति दें।`
        : `I have prepared a driver payment of ${fmtINR(amount)} (${mode.toUpperCase()}) for ${matchedDriver.name}. Please grant both permission steps below.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'add_driver_payment',
        titleEn: `Pay Driver — ${matchedDriver.name}`,
        titleHi: `ड्राइवर भुगतान — ${matchedDriver.name}`,
        summaryEn: `Pay ${fmtINR(amount)} via ${mode.toUpperCase()} to ${matchedDriver.name}.`,
        summaryHi: `${matchedDriver.name} को ${mode.toUpperCase()} से ${fmtINR(amount)} का भुगतान दर्ज करें।`,
        impactLinesEn: [
          `Current Driver Balance Due: ${fmtINR(matchedDriver.balance)}`,
          `Payment Amount: − ${fmtINR(amount)} (${mode.toUpperCase()})`,
          `Remaining Balance After Payment: ${fmtINR(remaining)}`,
        ],
        impactLinesHi: [
          `वर्तमान ड्राइवर बकाया: ${fmtINR(matchedDriver.balance)}`,
          `भुगतान राशि: − ${fmtINR(amount)} (${mode.toUpperCase()})`,
          `भुगतान के बाद शेष बकाया: ${fmtINR(remaining)}`,
        ],
        riskLevel: 'normal',
        payload: {
          driverId: matchedDriver.id,
          paymentDate: new Date().toISOString().slice(0, 10),
          amount,
          mode,
          paymentType: 'trip_settlement',
          notes: 'Paid via AI Assistant',
        },
      },
    };
  }

  // E. Add Delivery for Customer
  if (
    (lower.includes('delivery') || lower.includes('bhejo') || lower.includes('maal') || lower.includes('डिलीवरी') || lower.includes('माल') || lower.includes('भेज')) &&
    (lower.includes('add') || lower.includes('create') || lower.includes('record') || lower.includes('kar') || lower.includes('bhejo') || lower.includes('जोड़') || lower.includes('भेज') || lower.includes('दर्ज'))
  ) {
    if (!matchedCustomer) {
      return {
        reply: isHi
          ? `कृपया ग्राहक का नाम और वजन (KG) बताएं — जैसे: "Ramesh Yadav ko 200 kg Pashu Aahar delivery add karo"।`
          : `Please specify the customer and quantity in KG — e.g., "Add delivery 200 kg to Ramesh Yadav".`,
      };
    }

    const kgMatch = message.match(/(\d+(?:\.\d+)?)\s*(?:kg|किग्रा)/i);
    const nums = extractNumbers(message);
    const quantityKg = kgMatch ? Number(kgMatch[1]) : nums[0];
    if (!quantityKg || quantityKg <= 0) {
      return {
        reply: isHi
          ? `${matchedCustomer.name} के लिए कृपया मात्रा (KG) बताएं — जैसे: "${matchedCustomer.name.split(' ')[0]} ko 200 kg delivery add karo"।`
          : `Please include the quantity in KG for ${matchedCustomer.name} — e.g. "Add 200 kg delivery to ${matchedCustomer.name.split(' ')[0]}".`,
      };
    }

    const rateMatch = message.match(/(?:rate|@|भाव)\s*(?:rs|₹)?\s*(\d+(?:\.\d+)?)/i);
    const marketRate = settings?.defaultMarketRatePerKg ?? 26;
    const actualRate = rateMatch ? Number(rateMatch[1]) : marketRate;
    const totalAmount = Math.round(quantityKg * actualRate);
    const places = ['Betul', 'Amla', 'Shahpur', 'Multai', 'Chicholi', 'Bhainsdehi'];
    const deliveryPlace =
      places.find((p) => lower.includes(p.toLowerCase())) ?? matchedCustomer.villageCity;

    return {
      reply: isHi
        ? `${matchedCustomer.name} के लिए ${quantityKg} किग्रा डिलीवरी का बिल (${fmtINR(totalAmount)}) तैयार है। डेटाबेस में दर्ज करने के लिए कृपया दोनों अनुमतियाँ (Double Permission) दें।`
        : `I have prepared a delivery bill of ${quantityKg} KG (${fmtINR(totalAmount)}) for ${matchedCustomer.name}. Please confirm both permission steps below to record it.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'add_delivery',
        titleEn: `Add Delivery — ${matchedCustomer.name}`,
        titleHi: `नई डिलीवरी दर्ज करें — ${matchedCustomer.name}`,
        summaryEn: `${quantityKg} KG ${settings?.defaultProductName ?? 'Pashu Aahar'} @ ₹${actualRate}/KG to ${deliveryPlace} = ${fmtINR(totalAmount)}.`,
        summaryHi: `${deliveryPlace} में ${quantityKg} किग्रा ${settings?.defaultProductName ?? 'पशु आहार'} @ ₹${actualRate}/किग्रा = ${fmtINR(totalAmount)}।`,
        impactLinesEn: [
          `Customer: ${matchedCustomer.name} (${matchedCustomer.code})`,
          `Current Balance: ${fmtINR(matchedCustomer.balance)}`,
          `New Bill: + ${fmtINR(totalAmount)} → New Balance: ${fmtINR(matchedCustomer.balance + totalAmount)}`,
        ],
        impactLinesHi: [
          `ग्राहक: ${matchedCustomer.name} (${matchedCustomer.code})`,
          `वर्तमान बकाया: ${fmtINR(matchedCustomer.balance)}`,
          `नया बिल: + ${fmtINR(totalAmount)} → नया बकाया: ${fmtINR(matchedCustomer.balance + totalAmount)}`,
        ],
        riskLevel: 'normal',
        payload: {
          customerId: matchedCustomer.id,
          deliveryDate: new Date().toISOString().slice(0, 10),
          deliveryPlace,
          product: settings?.defaultProductName ?? 'Pashu Aahar',
          quantityKg,
          marketRatePerKg: marketRate,
          actualRatePerKg: actualRate,
          remarks: 'Recorded via AI Assistant',
        },
      },
    };
  }

  // F. Receive Payment from Customer
  if (
    matchedCustomer &&
    (lower.includes('payment') || lower.includes('receive') || lower.includes('jama') || lower.includes('paid') || lower.includes('भुगतान') || lower.includes('जमा') || lower.includes('प्राप्त') || lower.includes('रुपए')) &&
    (lower.includes('add') || lower.includes('receive') || lower.includes('record') || lower.includes('kar') || lower.includes('jama') || lower.includes('जमा') || lower.includes('दर्ज') || lower.includes('प्राप्त'))
  ) {
    const nums = extractNumbers(message);
    const amount = nums.find((n) => n > 0) ?? (matchedCustomer.balance > 0 ? matchedCustomer.balance : 0);
    if (!amount) {
      return {
        reply: isHi
          ? `${matchedCustomer.name} का बकाया ${fmtINR(matchedCustomer.balance)} है। कृपया प्राप्त राशि बताएं (जैसे: "Ramesh Yadav se 3000 cash payment jama karo")।`
          : `${matchedCustomer.name} has ${fmtINR(matchedCustomer.balance)} due. Please specify the amount received (e.g. "Receive 3000 cash payment from ${matchedCustomer.name.split(' ')[0]}").`,
      };
    }

    const mode = detectPaymentMode(message);
    const remaining = matchedCustomer.balance - amount;

    return {
      reply: isHi
        ? `${matchedCustomer.name} से ${fmtINR(amount)} (${mode.toUpperCase()}) भुगतान दर्ज करने का प्रस्ताव तैयार है। कृपया नीचे दोनों चरणों की अनुमति दें।`
        : `I have prepared a payment receipt of ${fmtINR(amount)} (${mode.toUpperCase()}) for ${matchedCustomer.name}. Please approve both permission steps below.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'add_payment',
        titleEn: `Receive Payment — ${matchedCustomer.name}`,
        titleHi: `भुगतान प्राप्त करें — ${matchedCustomer.name}`,
        summaryEn: `Record ${fmtINR(amount)} (${mode.toUpperCase()}) payment from ${matchedCustomer.name}.`,
        summaryHi: `${matchedCustomer.name} से ${mode.toUpperCase()} द्वारा ${fmtINR(amount)} भुगतान दर्ज करें।`,
        impactLinesEn: [
          `Current Outstanding: ${fmtINR(matchedCustomer.balance)}`,
          `Payment Received: − ${fmtINR(amount)} (${mode.toUpperCase()})`,
          `Remaining Balance: ${fmtINR(remaining)}`,
        ],
        impactLinesHi: [
          `वर्तमान बकाया: ${fmtINR(matchedCustomer.balance)}`,
          `प्राप्त भुगतान: − ${fmtINR(amount)} (${mode.toUpperCase()})`,
          `भुगतान के बाद शेष बकाया: ${fmtINR(remaining)}`,
        ],
        riskLevel: 'normal',
        payload: {
          customerId: matchedCustomer.id,
          paymentDate: new Date().toISOString().slice(0, 10),
          amount,
          mode,
          notes: 'Recorded via AI Assistant',
        },
      },
    };
  }

  // G. Add New Customer (extracts mobile + name + optional village)
  if (
    (lower.includes('customer') || lower.includes('grahak') || lower.includes('ग्राहक')) &&
    (lower.includes('add') || lower.includes('new') || lower.includes('create') || lower.includes('naya') || lower.includes('जोड़') || lower.includes('नया'))
  ) {
    const mobileMatch = message.match(/\b([6-9]\d{9})\b/);
    if (!mobileMatch) {
      return {
        reply: isHi
          ? `नया ग्राहक जोड़ने के लिए कृपया नाम, 10 अंकों का मोबाइल नंबर और गाँव बताएं — जैसे: "Naya customer add karo Sunil Verma 9826112233 Multai"।`
          : `To add a new customer, please include their name, 10-digit mobile number, and village/city — e.g., "Add customer Sunil Verma 9826112233 Multai".`,
      };
    }

    const mobile = mobileMatch[1];
    const places = ['Betul', 'Amla', 'Shahpur', 'Multai', 'Chicholi', 'Bhainsdehi'];
    const villageCity = places.find((p) => lower.includes(p.toLowerCase())) ?? 'Betul';
    const cleanedName = message
      .replace(mobile, '')
      .replace(/add|new|create|customer|grahak|naya|karo|जोड़ें|जोड़ो|नया|ग्राहक|करो/gi, '')
      .replace(new RegExp(villageCity, 'i'), '')
      .replace(/\s+/g, ' ')
      .trim();
    const name = cleanedName.length >= 2 ? cleanedName : 'New Customer';

    return {
      reply: isHi
        ? `नए ग्राहक "${name}" (${mobile}, ${villageCity}) को जोड़ने का प्रस्ताव तैयार है। कृपया नीचे दोनों अनुमतियाँ दें।`
        : `I have prepared a new customer entry for "${name}" (${mobile}, ${villageCity}). Please confirm both permission steps below.`,
      proposedAction: {
        id: `act-${Date.now()}`,
        type: 'add_customer',
        titleEn: `Add New Customer — ${name}`,
        titleHi: `नया ग्राहक जोड़ें — ${name}`,
        summaryEn: `Create customer account for ${name} (${mobile}) in ${villageCity}.`,
        summaryHi: `${villageCity} के ${name} (${mobile}) का नया ग्राहक खाता बनाएं।`,
        impactLinesEn: [
          `Name: ${name}`,
          `Mobile: ${mobile}`,
          `Village / City: ${villageCity}`,
        ],
        impactLinesHi: [
          `नाम: ${name}`,
          `मोबाइल: ${mobile}`,
          `गाँव / शहर: ${villageCity}`,
        ],
        riskLevel: 'normal',
        payload: {
          name,
          mobile,
          villageCity,
          address: `Main Market, ${villageCity}`,
          notes: 'Created via AI Assistant',
        },
      },
    };
  }

  // ------------------------------------------------------------------
  // 2. INFORMATIONAL Q&A INTENTS (Full Website Knowledge)
  // ------------------------------------------------------------------

  // Specific Customer Query
  if (matchedCustomer) {
    const c = matchedCustomer;
    return {
      reply: isHi
        ? `📋 **${c.name}** (${c.code}) का पूरा विवरण:\n• मोबाइल: ${c.mobile}\n• स्थान: ${c.address}, ${c.villageCity}\n• कुल डिलीवरी: ${c.totalDeliveries} बार (${c.totalKg.toLocaleString('en-IN')} किग्रा)\n• कुल बिल राशि: ${fmtINR(c.totalBilled)}\n• कुल प्राप्त भुगतान: ${fmtINR(c.totalPaid)}\n• **शेष बकाया: ${fmtINR(c.balance)}**`
        : `📋 **${c.name}** (${c.code}) Account Summary:\n• Mobile: ${c.mobile}\n• Location: ${c.address}, ${c.villageCity}\n• Deliveries: ${c.totalDeliveries} (${c.totalKg.toLocaleString('en-IN')} KG)\n• Total Billed: ${fmtINR(c.totalBilled)}\n• Total Paid: ${fmtINR(c.totalPaid)}\n• **Remaining Balance: ${fmtINR(c.balance)}**`,
      navigationLink: {
        labelEn: `Open ${c.name} Khata`,
        labelHi: `${c.name} का खाता खोलें`,
        to: `/customers/${c.id}`,
      },
    };
  }

  // Specific Driver Query
  if (matchedDriver) {
    const d = matchedDriver;
    return {
      reply: isHi
        ? `🚛 **${d.name}** (${d.code}) की पूरी जानकारी:\n• मोबाइल: ${d.mobile}\n• वाहन: ${d.vehicleNumber} (${d.vehicleType})\n• लाइसेंस नंबर: ${d.licenseNumber}\n• कुल ट्रिप: ${d.totalTrips} (${d.totalKg.toLocaleString('en-IN')} किग्रा लोड)\n• कुल ट्रिप भाड़ा देय: ${fmtINR(d.totalEarned)}\n• कुल भुगतान: ${fmtINR(d.totalPaid)}\n• **शेष देय बकाया: ${fmtINR(d.balance)}**`
        : `🚛 **${d.name}** (${d.code}) Driver Summary:\n• Mobile: ${d.mobile}\n• Vehicle: ${d.vehicleNumber} (${d.vehicleType})\n• License: ${d.licenseNumber}\n• Trips Completed: ${d.totalTrips} (${d.totalKg.toLocaleString('en-IN')} KG)\n• Total Earned: ${fmtINR(d.totalEarned)}\n• Total Paid: ${fmtINR(d.totalPaid)}\n• **Balance Payable: ${fmtINR(d.balance)}**`,
      navigationLink: {
        labelEn: 'Open Drivers & Trips',
        labelHi: 'ड्राइवर एवं ट्रिप खोलें',
        to: '/drivers',
      },
    };
  }

  // Invoice Lookup (e.g. INV-2026-0114)
  const billMatch = message.match(/INV-\d{4}-\d+/i);
  if (billMatch) {
    const billNo = billMatch[0].toUpperCase();
    const del = deliveries.find((d) => d.billNumber.toUpperCase() === billNo);
    if (del) {
      const cust = customerStats.find((c) => c.id === del.customerId);
      return {
        reply: isHi
          ? `🧾 बिल **${del.billNumber}**:\n• ग्राहक: ${cust?.name ?? '-'}\n• दिनांक: ${del.deliveryDate}\n• स्थान: ${del.deliveryPlace}\n• मात्रा: ${del.quantityKg} किग्रा @ ₹${del.actualRatePerKg}/किग्रा\n• कुल बिल: **${fmtINR(del.totalAmount)}**`
          : `🧾 Invoice **${del.billNumber}**:\n• Customer: ${cust?.name ?? '-'}\n• Date: ${del.deliveryDate}\n• Place: ${del.deliveryPlace}\n• Quantity: ${del.quantityKg} KG @ ₹${del.actualRatePerKg}/KG\n• Total: **${fmtINR(del.totalAmount)}**`,
        navigationLink: {
          labelEn: 'Open Bills & Invoices',
          labelHi: 'बिल एवं इनवॉइस खोलें',
          to: '/invoices',
        },
      };
    }
  }

  // Drivers / Trips Overview
  if (lower.includes('driver') || lower.includes('trip') || lower.includes('vehicle') || lower.includes('गाड़ी') || lower.includes('ड्राइवर') || lower.includes('ट्रिप')) {
    const driverLines = driverStats.map((d) =>
      isHi
        ? `• ${d.name} (${d.vehicleNumber}): ${d.totalTrips} ट्रिप, बकाया ${fmtINR(d.balance)}`
        : `• ${d.name} (${d.vehicleNumber}): ${d.totalTrips} trips, due ${fmtINR(d.balance)}`
    );
    return {
      reply: isHi
        ? `🚛 **ड्राइवर एवं ट्रिप सारांश**:\n• कुल ड्राइवर: ${drivers.length} | कुल ट्रिप: ${driverTrips.length}\n• कुल ट्रिप देय: ${fmtINR(totalDriverPayable)} | भुगतान: ${fmtINR(totalDriverPaid)} | **कुल शेष बकाया: ${fmtINR(totalDriverDue)}**\n\n${driverLines.join('\n')}`
        : `🚛 **Drivers & Trips Overview**:\n• Drivers: ${drivers.length} | Total Trips: ${driverTrips.length}\n• Total Payable: ${fmtINR(totalDriverPayable)} | Paid: ${fmtINR(totalDriverPaid)} | **Balance Due: ${fmtINR(totalDriverDue)}**\n\n${driverLines.join('\n')}`,
      navigationLink: {
        labelEn: 'Go to Drivers & Trips',
        labelHi: 'ड्राइवर पेज खोलें',
        to: '/drivers',
      },
    };
  }

  // Outstanding / Top Debtors Query
  if (
    lower.includes('baki') ||
    lower.includes('bakaya') ||
    lower.includes('due') ||
    lower.includes('outstanding') ||
    lower.includes('pending') ||
    lower.includes('बकाया') ||
    lower.includes('बाकी') ||
    lower.includes('उधार')
  ) {
    const topDue = [...customerStats]
      .filter((c) => c.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 6);

    const lines = topDue.map(
      (c, i) => `${i + 1}. ${c.name} (${c.villageCity}) — **${fmtINR(c.balance)}**`
    );

    return {
      reply: isHi
        ? `💰 **कुल ग्राहक बकाया राशि: ${fmtINR(totalCustomerOutstanding)}**\n\nप्रमुख बकाया ग्राहक:\n${lines.join('\n')}`
        : `💰 **Total Customer Outstanding: ${fmtINR(totalCustomerOutstanding)}**\n\nTop Pending Balances:\n${lines.join('\n')}`,
      navigationLink: {
        labelEn: 'View Customers',
        labelHi: 'ग्राहक सूची देखें',
        to: '/customers',
      },
    };
  }

  // Settings / Market Rate / Bank / UPI Query
  if (
    lower.includes('rate') ||
    lower.includes('bhav') ||
    lower.includes('upi') ||
    lower.includes('bank') ||
    lower.includes('gst') ||
    lower.includes('setting') ||
    lower.includes('भाव') ||
    lower.includes('बैंक')
  ) {
    return {
      reply: isHi
        ? `⚙️ **व्यापार एवं बिलिंग सेटिंग्स (${settings?.businessNameHi})**:\n• वर्तमान बाजार भाव: **₹${settings?.defaultMarketRatePerKg}/किग्रा** (${settings?.defaultProductName})\n• GST स्थिति: ${settings?.gstEnabled ? `चालू (${settings.gstRatePercent}% • ${settings.gstin})` : 'बंद (Non-GST)'}\n• बैंक: ${settings?.bankName} (A/C: ${settings?.accountNumber}, IFSC: ${settings?.ifscCode})\n• UPI ID: ${settings?.upiId}`
        : `⚙️ **Business & Billing Settings (${settings?.businessName})**:\n• Default Market Rate: **₹${settings?.defaultMarketRatePerKg}/KG** (${settings?.defaultProductName})\n• GST Billing: ${settings?.gstEnabled ? `Enabled (${settings.gstRatePercent}% • ${settings.gstin})` : 'Disabled (Non-GST)'}\n• Bank: ${settings?.bankName} (A/C: ${settings?.accountNumber}, IFSC: ${settings?.ifscCode})\n• UPI ID: ${settings?.upiId}`,
      navigationLink: {
        labelEn: 'Open Settings',
        labelHi: 'सेटिंग्स खोलें',
        to: '/settings',
      },
    };
  }

  // Help / Website Guide
  if (lower.includes('help') || lower.includes('kya kar') || lower.includes('what can') || lower.includes('मदद') || lower.includes('कैसे')) {
    return {
      reply: isHi
        ? `🤖 मैं **${settings?.businessNameHi ?? 'पशु आहार ERP'}** का पूरा AI सहायक हूँ। आप मुझसे पूछ सकते हैं:\n• किसी भी ग्राहक का बकाया और बही-खाता (जैसे *"Ramesh Yadav ka khata batao"*)\n• व्यापार की कुल बिक्री, भुगतान और बकाया रिपोर्ट\n• ड्राइवर की ट्रिप, गाड़ी नंबर, और भाड़ा हिसाब\n• इनवॉइस विवरण (जैसे *"INV-2026-0114"*)\n\n🔒 **मैं ये काम भी कर सकता हूँ (2-चरणीय अनुमति / Double Permission के बाद)**:\n• डिलीवरी जोड़ना (*"Ramesh Yadav ko 200 kg delivery add karo"*)\n• ग्राहक भुगतान दर्ज करना (*"Suresh Patel se 5000 UPI payment jama karo"*)\n• ड्राइवर ट्रिप या भुगतान दर्ज करना\n• डिफ़ॉल्ट बाजार भाव बदलना (*"Market rate 28 kar do"*)`
        : `🤖 I am your complete **${settings?.businessName ?? 'Pashu Aahar ERP'} AI Assistant**. You can ask me anything about:\n• Any customer's Khata, deliveries, or pending balance (e.g. *"Ramesh Yadav balance"*)\n• Total sales, collections, and top outstanding dues\n• Driver profiles, trips, vehicle numbers, and driver dues\n• Invoice details (e.g. *"INV-2026-0114"*), market rate, & UPI/Bank info\n\n🔒 **Actions I can perform (with Double Permission)**:\n• Add Delivery (*"Add 200 kg delivery to Ramesh Yadav"*)\n• Receive Customer Payment (*"Receive 3000 cash payment from Ramesh Yadav"*)\n• Add Driver Trip / Pay Driver\n• Update Default Market Rate (*"Set market rate to 28"*)`,
    };
  }

  // Default: Complete Business Summary
  return {
    reply: isHi
      ? `📊 **${settings?.businessNameHi ?? 'पशु आहार ERP'} — लाइव व्यापार सारांश**:\n• कुल ग्राहक: **${customers.length}**\n• कुल डिलीवरी: **${deliveries.length}** (${totalKgDelivered.toLocaleString('en-IN')} किग्रा)\n• कुल बिक्री: **${fmtINR(totalSales)}**\n• कुल प्राप्त भुगतान: **${fmtINR(totalCollected)}**\n• कुल ग्राहक बकाया: **${fmtINR(totalCustomerOutstanding)}**\n• सक्रिय/कुल ड्राइवर: **${drivers.length}** (${driverTrips.length} ट्रिप • ड्राइवर बकाया: **${fmtINR(totalDriverDue)}**)\n• वर्तमान बाजार भाव: **₹${settings?.defaultMarketRatePerKg ?? 26}/किग्रा**\n\nकिसी भी ग्राहक, ड्राइवर, बिल या एक्शन के बारे में पूछें!`
      : `📊 **${settings?.businessName ?? 'Pashu Aahar ERP'} — Live Business Overview**:\n• Customers: **${customers.length}**\n• Deliveries: **${deliveries.length}** (${totalKgDelivered.toLocaleString('en-IN')} KG)\n• Total Sales: **${fmtINR(totalSales)}**\n• Payments Collected: **${fmtINR(totalCollected)}**\n• Customer Outstanding: **${fmtINR(totalCustomerOutstanding)}**\n• Drivers & Trips: **${drivers.length} drivers** (${driverTrips.length} trips • Driver Due: **${fmtINR(totalDriverDue)}**)\n• Market Rate: **₹${settings?.defaultMarketRatePerKg ?? 26}/KG**\n\nAsk me about any customer, driver, invoice, or tell me an action to perform!`,
  };
}

async function tryGeminiAssistant(params: {
  apiKey: string;
  message: string;
  isHi: boolean;
  summary: Record<string, unknown>;
  customers: Array<Record<string, unknown>>;
  drivers: Array<Record<string, unknown>>;
}): Promise<AssistantResponse | null> {
  const systemPrompt = `You are the official AI Assistant for a Pashu Aahar Business Management ERP.
Reply in ${params.isHi ? 'Hindi (Devanagari) or clear Hinglish matching the user' : 'English'}.
You have complete live database context below:
SUMMARY: ${JSON.stringify(params.summary)}
CUSTOMERS: ${JSON.stringify(params.customers)}
DRIVERS: ${JSON.stringify(params.drivers)}

Rules:
- Never invent numbers; use only the exact data provided above.
- If the user asks to perform an action (add_delivery, add_payment, add_customer, add_driver_trip, add_driver_payment, update_market_rate, delete_customer), DO NOT claim you already executed it; instead output a JSON object with {"reply": "...", "proposedAction": {...}} matching the exact schema, or if only answering a question, output {"reply": "..."}.
Return ONLY valid JSON.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(params.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: `${systemPrompt}\n\nUSER MESSAGE: ${params.message}` }] },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    }
  );

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text) as AssistantResponse;
  if (typeof parsed?.reply === 'string') return parsed;
  return null;
}
