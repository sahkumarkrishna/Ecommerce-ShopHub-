import { useToast, dismiss } from "@/hooks/use-toast"
import { Toast, ToastClose, ToastDescription, ToastTitle } from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <>
      <style>{`
        @keyframes toast-slide-in {
          0% { opacity: 0; transform: translateX(100%); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes toast-slide-out {
          0% { opacity: 1; transform: translateX(0); }
          100% { opacity: 0; transform: translateX(100%); }
        }
        .toast-enter {
          animation: toast-slide-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .toast-exit {
          animation: toast-slide-out 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
      <div className="fixed top-4 right-4 z-[100] flex max-h-screen w-full max-w-sm flex-col gap-3">
        {toasts.map((t) => (
          <div key={t.id} className="toast-enter">
            <Toast variant={t.variant} onClose={() => dismiss(t.id)}>
              {t.title && <ToastTitle>{t.title}</ToastTitle>}
              <ToastDescription>{t.message}</ToastDescription>
              <ToastClose onClick={() => dismiss(t.id)} />
            </Toast>
          </div>
        ))}
      </div>
    </>
  )
}
