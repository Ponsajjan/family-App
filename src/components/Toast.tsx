'use client';

import React, { createContext, useContext, useState, useRef, useCallback, useMemo } from "react";
import { CloseIcon, Error, Info, Success, Warning } from "@/utils/Icons";
import SafeMessage from "@/components/SafeMessage";

interface Toast {
    id: number;
    component: React.ReactNode;
    type: 'info' | 'success' | 'error' | 'warning';
    duration: number;
}

interface ToastContextType {
    show: (component: React.ReactNode, type: Toast["type"], timeout?: number) => void;
    close: (id: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
    const context = useContext(ToastContext);
    return context;
};

function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const timeoutsRef = useRef<{ [key: number]: NodeJS.Timeout }>({});
    const nextIdRef = useRef(0);

    const close = useCallback((id: number) => {
        clearTimeout(timeoutsRef.current[id]);
        delete timeoutsRef.current[id];
        setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id));
    }, []);

    const show = useCallback(
        (component: React.ReactNode, type: Toast["type"] = 'info', timeout: number = 5000) => {
            const id = ++nextIdRef.current;
            setToasts((prevToasts) => [...prevToasts, { id, component, type, duration: timeout }]);

            const timeoutId = setTimeout(() => {
                close(id);
            }, timeout);
            timeoutsRef.current[id] = timeoutId;
        },
        [close]
    );

    const contextValue = useMemo(() => ({ show, close }), [show, close]);

    const toastIcons: { [key in Toast["type"]]: any } = {
        success: <Success aria-hidden="true" />,
        error: <Error aria-hidden="true" />,
        warning: <Warning aria-hidden="true" />,
        info: <Info aria-hidden="true" />,
    };

    const toastTypeLabels: { [key in Toast["type"]]: string } = {
        success: 'Success',
        error: 'Error',
        warning: 'Warning',
        info: 'Info',
    };

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            <div
                aria-live="polite"
                aria-atomic="false"
                className="fixed top-16 left-1/2 transform -translate-x-1/2 flex flex-col mx-auto items-center justify-center space-y-1 z-[104] w-full px-4 pointer-events-none overflow-hidden"
            >
                {toasts.map(({ id, component, type, duration }) => (
                    <div
                        key={id}
                        role="alert"
                        aria-label={`${toastTypeLabels[type]} notification`}
                        style={{ "--toast-duration": `${duration}ms` } as React.CSSProperties}
                        className="toast_in delay-100 transition-all duration-300 ease-in-out w-full md:min-w-60 max-w-96 bg-field_color relative p-2 border border-border_active overflow-hidden rounded-md pointer-events-auto"
                    >
                        <div className="flex justify-between gap-2">
                            {toastIcons[type]}
                            <span className="md:text-xl text-text_color w-72"><SafeMessage text={component} /></span>
                            <button
                                onClick={() => close(id)}
                                className="w-6 h-6"
                                aria-label="Dismiss notification"
                            >
                                <CloseIcon aria-hidden="true" />
                            </button>
                        </div>
                        <div
                            style={{ "--progress-duration": `${duration * 0.92}ms` } as React.CSSProperties}
                            className="progress active absolute bottom-0 left-0 w-full h-1 bg-field_hover"
                            aria-hidden="true"
                        ></div>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export default ToastProvider;
