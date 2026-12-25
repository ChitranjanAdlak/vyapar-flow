import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { apiRequest } from '@/services/apiClient';
import { Modal } from '@/components/common/Modal';

export interface ProposedAction {
  id: string;
  type:
    | 'add_delivery'
    | 'add_payment'
    | 'add_customer'
    | 'add_driver_trip'
    | 'add_driver_payment'
    | 'update_market_rate'
    | 'delete_customer';
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  impactLinesEn: string[];
  impactLinesHi: string[];
  riskLevel: 'normal' | 'high';
  payload: Record<string, unknown>;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  proposedAction?: ProposedAction;
  actionState?: 'pending' | 'executed' | 'cancelled';
  navigationLink?: { labelEn: string; labelHi: string; to: string };
}

function renderFormattedText(text: string): React.ReactNode {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className={lineIdx > 0 ? 'mt-1' : ''}>
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={i} className="font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={i}>{part}</React.Fragment>;
        })}
      </p>
    );
  });
}

export const AiAssistantWidget: React.FC = () => {
  const { language, t } = useLanguage();
  const { refreshData } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: t.assistant.greeting,
    },
  ]);

  // Step 2 Double Permission state
  const [step2Target, setStep2Target] = useState<{
    messageId: string;
    action: ProposedAction;
  } | null>(null);
  const [step2Verified, setStep2Verified] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: t.assistant.greeting } : m))
    );
  }, [t.assistant.greeting]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, isSending]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: content,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setIsSending(true);

    try {
      const res = await apiRequest<{
        reply: string;
        proposedAction?: ProposedAction;
        navigationLink?: { labelEn: string; labelHi: string; to: string };
      }>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: content, language }),
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        proposedAction: res.proposedAction,
        actionState: res.proposedAction ? 'pending' : undefined,
        navigationLink: res.navigationLink,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelProposal = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, actionState: 'cancelled' } : m))
    );
    setMessages((prev) => [
      ...prev,
      {
        id: `a-cancel-${Date.now()}`,
        role: 'assistant',
        text: t.assistant.cancelledMsg,
      },
    ]);
  };

  const handleOpenStep2 = (messageId: string, action: ProposedAction) => {
    setStep2Verified(false);
    setStep2Target({ messageId, action });
  };

  const handleConfirmStep2 = async () => {
    if (!step2Target || !step2Verified || isExecuting) return;
    setIsExecuting(true);

    try {
      const res = await apiRequest<{
        ok: boolean;
        summaryEn: string;
        summaryHi: string;
        link?: string;
      }>('/api/assistant/execute', {
        method: 'POST',
        body: JSON.stringify({
          permissionStep1Granted: true,
          permissionStep2Confirmed: true,
          action: {
            type: step2Target.action.type,
            payload: step2Target.action.payload,
          },
        }),
      });

      await refreshData();

      const summaryText = language === 'hi' ? res.summaryHi : res.summaryEn;
      showToast(summaryText);

      setMessages((prev) =>
        prev.map((m) =>
          m.id === step2Target.messageId ? { ...m, actionState: 'executed' } : m
        )
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-exec-${Date.now()}`,
          role: 'assistant',
          text: `✅ ${summaryText}`,
          navigationLink: res.link
            ? {
                labelEn: 'View Updated Page',
                labelHi: 'अपडेट किया गया पेज देखें',
                to: res.link,
              }
            : undefined,
        },
      ]);

      setStep2Target(null);
      setStep2Verified(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <>
      {/* Floating Button (Positioned above mobile bottom nav) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="no-print fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 text-xs sm:text-sm font-bold shadow-xl hover:shadow-2xl transition-all active:scale-95"
          aria-label={t.assistant.buttonLabel}
        >
          <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          <span>{t.assistant.buttonLabel}</span>
        </button>
      )}

      {/* Assistant Drawer */}
      {open && (
        <div className="no-print fixed inset-0 sm:inset-auto sm:right-5 sm:bottom-5 z-50 sm:w-[430px] sm:h-[650px] sm:max-h-[86vh] flex flex-col sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-emerald-600 text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{t.assistant.title}</h3>
                <p className="text-[11px] text-emerald-100 truncate">{t.assistant.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-xl hover:bg-white/15 transition-colors"
              aria-label="Close AI Assistant"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex gap-1.5 overflow-x-auto shrink-0">
            {t.assistant.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/40 dark:bg-slate-950/30">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm'
                  }`}
                >
                  {renderFormattedText(msg.text)}

                  {msg.navigationLink && (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(msg.navigationLink!.to);
                        if (window.innerWidth < 640) setOpen(false);
                      }}
                      className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:underline"
                    >
                      <span>
                        {language === 'hi'
                          ? msg.navigationLink.labelHi
                          : msg.navigationLink.labelEn}
                      </span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {/* Permission Step 1 of 2 Card */}
                {msg.proposedAction && (
                  <div className="mt-2 w-full max-w-[92%] rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {t.assistant.step1Badge}
                      </span>
                      {msg.proposedAction.riskLevel === 'high' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                          {t.assistant.highRiskLabel}
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {language === 'hi'
                          ? msg.proposedAction.titleHi
                          : msg.proposedAction.titleEn}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {language === 'hi'
                          ? msg.proposedAction.summaryHi
                          : msg.proposedAction.summaryEn}
                      </p>
                    </div>

                    <ul className="text-[11px] text-slate-700 dark:text-slate-300 space-y-0.5 bg-white/70 dark:bg-slate-900/60 rounded-xl p-2.5 border border-amber-200/60 dark:border-amber-900/40">
                      {(language === 'hi'
                        ? msg.proposedAction.impactLinesHi
                        : msg.proposedAction.impactLinesEn
                      ).map((line, i) => (
                        <li key={i}>• {line}</li>
                      ))}
                    </ul>

                    {msg.actionState === 'pending' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenStep2(msg.id, msg.proposedAction!)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-semibold shadow-sm"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {t.assistant.step1Btn}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelProposal(msg.id)}
                          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          {t.assistant.cancelBtn}
                        </button>
                      </div>
                    )}

                    {msg.actionState === 'executed' && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        2/2 Approved & Executed
                      </p>
                    )}

                    {msg.actionState === 'cancelled' && (
                      <p className="text-xs font-semibold text-slate-500">
                        {t.assistant.cancelledMsg}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                <span>{t.assistant.thinking}</span>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.assistant.placeholder}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 transition-colors shrink-0"
              aria-label={t.assistant.send}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Permission Step 2 of 2 Confirmation Modal */}
      <Modal
        open={Boolean(step2Target)}
        onClose={() => setStep2Target(null)}
        title={t.assistant.step2Title}
        maxWidthClass="max-w-md"
      >
        {step2Target && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5">
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {t.assistant.step2Desc}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 space-y-1.5">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {language === 'hi' ? step2Target.action.titleHi : step2Target.action.titleEn}
              </p>
              <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-1">
                {(language === 'hi'
                  ? step2Target.action.impactLinesHi
                  : step2Target.action.impactLinesEn
                ).map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 p-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <input
                type="checkbox"
                checked={step2Verified}
                onChange={(e) => setStep2Verified(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {t.assistant.step2Checkbox}
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setStep2Target(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                {t.assistant.cancelBtn}
              </button>
              <button
                type="button"
                disabled={!step2Verified || isExecuting}
                onClick={handleConfirmStep2}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm disabled:opacity-45 ${
                  step2Target.action.riskLevel === 'high'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isExecuting && <Loader2 className="h-4 w-4 animate-spin" />}
                {t.assistant.step2ConfirmBtn}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
