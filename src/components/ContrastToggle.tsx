"use client";

import { useEffect, useState } from "react";
import { CONTRAST_OPTIONS, ContrastLevel, applyContrast, getStoredContrast } from "@/utils/contrast";

export default function ContrastToggle() {
    const [level, setLevel] = useState<ContrastLevel>('default');

    useEffect(() => {
        setLevel(getStoredContrast());
    }, []);

    const choose = (value: ContrastLevel) => {
        setLevel(value);
        applyContrast(value);
    };

    return (
        <div className="bg-field_color shadow-md border border-border_color rounded-lg p-4 mb-4">
            <h2 id="contrast-heading" className="text-xl flex items-center font-medium md:font-semibold">
                Background Contrast
            </h2>
            <div role="radiogroup" aria-labelledby="contrast-heading" className="mt-3 grid grid-cols-3 gap-2">
                {CONTRAST_OPTIONS.map(option => {
                    const selected = level === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => choose(option.value)}
                            className={`flex flex-col items-center gap-1.5 rounded-md border py-2 px-1 text-sm transition-colors ${selected ? 'border-border_active bg-accent_color_hover text-accent_contrast' : 'border-border_color hover:bg-field_hover'}`}
                        >
                            <span
                                aria-hidden="true"
                                className="block h-5 w-10 rounded border border-black/40"
                                style={{ background: option.swatch }}
                            />
                            {option.label}
                        </button>
                    );
                })}
            </div>
            <p className="mt-2 opacity-65 text-sm">
                Adjust how the app&apos;s background stands out from text and cards.
            </p>
        </div>
    );
}
