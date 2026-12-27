(() => {
    const grids = new Map();
    const RATIO_SEPARATOR = /\s*[:：xX×/]\s*/;
    const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

    function ratioParts(text) {
        return text.trim().split(RATIO_SEPARATOR);
    }

    function parseRatio(text) {
        const parts = ratioParts(text);
        if (parts.length > 2 || !parts.every((part) => NUMBER.test(part))) return NaN;
        const [numerator, denominator = 1] = parts.map(Number);
        if (![numerator, denominator].every((part) => Number.isFinite(part) && part > 0)) return NaN;
        return numerator / denominator;
    }

    function computeResolution(base, ratio, alignment) {
        const area = base * base;
        const align = (value) => Math.max(alignment, Math.floor(value / alignment + 0.5) * alignment);
        return [align(Math.sqrt(area * ratio)), align(Math.sqrt(area / ratio))];
    }

    function initGrid(panel) {
        const tab = panel.dataset.tab;
        const dimensions = [`#${tab}_width`, `#${tab}_height`];
        const size = panel.querySelector(`#rrg-base-${tab}`);
        const custom = panel.querySelector(`#rrg-custom-${tab}`);
        const summary = panel.querySelector("[data-rrg-current]");
        const manual = panel.querySelector("[data-rrg-manual]");
        const status = panel.querySelector("[data-rrg-status]");
        let base = size.valueAsNumber;
        let alignment = 64;
        let ratio = "1:1";

        function inputs() {
            return dimensions.map((selector) => gradioApp().querySelector(selector + ' input[type="number"]'));
        }

        function selectedRatio() {
            return parseRatio(ratio === "Custom" ? custom.value : ratio);
        }

        function sync() {
            const fields = inputs();
            if (!fields.every(Boolean)) return;
            const actual = fields.map((input) => input.valueAsNumber);
            if (!actual.every(Number.isFinite)) return;

            summary.textContent = actual.join(" × ");
            const target = computeResolution(base, selectedRatio(), alignment);
            const matches = actual.every((value, index) => value === target[index]);
            manual.hidden = matches;
            for (const button of panel.querySelectorAll("[data-base], [data-align], [data-ratio]")) {
                const {base: preset, align, ratio: label} = button.dataset;
                const active = preset === String(base) || align === String(alignment) || (matches && label === ratio);
                button.setAttribute("aria-pressed", String(active));
            }
            for (const button of panel.querySelectorAll("[data-adjust]")) {
                const next = base + Number(button.dataset.adjust);
                button.disabled = next < Number(size.min) || next > Number(size.max);
            }
        }

        function report(message) {
            status.textContent = message;
            status.hidden = !message;
            sync();
        }

        function apply() {
            size.value = base;
            size.removeAttribute("aria-invalid");
            const aspect = selectedRatio();
            if (!Number.isFinite(aspect) || aspect <= 0) {
                custom.setAttribute("aria-invalid", "true");
                report("Enter a positive ratio, for example 16:10 or 1.85.");
                return;
            }
            custom.removeAttribute("aria-invalid");

            const fields = inputs();
            if (!fields.every(Boolean)) return;
            const target = computeResolution(base, aspect, alignment);
            const ranges = fields.map((input) => [Number(input.min), Number(input.max)]);
            if (!target.every((value, index) => value >= ranges[index][0] && value <= ranges[index][1])) {
                const [width, height] = ranges.map(([min, max]) => min + "–" + max);
                report("Calculated " + target.join(" × ") + " is outside the Forge range (" + width + " × " + height + ").");
                return;
            }

            // Feed the native number inputs so Gradio receives the exact values,
            // even when Forge's range slider uses a coarser global step.
            for (const [index, field] of fields.entries()) {
                field.value = target[index];
                updateInput(field);
            }
            report("");
        }

        function setBase(next) {
            base = next;
            apply();
        }

        size.addEventListener("change", () => {
            const next = size.valueAsNumber;
            if (!Number.isInteger(next) || next < Number(size.min) || next > Number(size.max)) {
                size.setAttribute("aria-invalid", "true");
                report("Enter a whole base size from " + size.min + " to " + size.max + ".");
                return;
            }
            const step = Number(size.step);
            setBase(Math.floor(next / step + 0.5) * step);
        });

        custom.addEventListener("change", () => {
            ratio = "Custom";
            apply();
        });

        panel.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" || event.isComposing || (event.target !== size && event.target !== custom)) return;
            event.preventDefault();
            event.target.blur();
        });

        panel.addEventListener("click", (event) => {
            const button = event.target.closest("button");
            if (!button) return;
            const choice = button.dataset;
            if (choice.base) {
                setBase(Number(choice.base));
            } else if (choice.adjust) {
                setBase(base + Number(choice.adjust));
            } else if (choice.align) {
                alignment = Number(choice.align);
                apply();
            } else if (choice.ratio) {
                ratio = choice.ratio;
                apply();
            } else if ("swap" in choice) {
                if (ratio === "Custom") {
                    const aspect = selectedRatio();
                    if (Number.isFinite(aspect) && aspect > 0) {
                        const [numerator, denominator = "1"] = ratioParts(custom.value);
                        custom.value = denominator + ":" + numerator;
                    }
                } else {
                    ratio = ratioParts(ratio).reverse().join(":");
                }
                apply();
            }
        });

        return {panel, sync};
    }

    function mount() {
        for (const panel of gradioApp().querySelectorAll(".rrg-panel[data-tab]")) {
            const tab = panel.dataset.tab;
            if (grids.get(tab)?.panel === panel) continue;
            const grid = initGrid(panel);
            grids.set(tab, grid);
            grid.sync();
        }
    }

    window.resolutionRatioGridNativeChanged = () => {
        for (const grid of grids.values()) grid.sync();
        return [];
    };
    onUiLoaded(mount);
    onAfterUiUpdate(mount);
})();
