import gradio as gr

from modules import scripts

STANDARD_RATIOS = ("9:21", "9:16", "2:3", "3:4", "1:1", "4:3", "3:2", "16:9", "21:9")
LEGACY_RATIOS = ("4:7", "13:19", "7:9", "9:7", "19:13", "7:4")


def buttons(attribute, values):
    return "".join(
        f'<button type="button" data-{attribute}="{value}" aria-pressed="false">{label}</button>'
        for value, label in values
    )


class ResolutionRatioGrid(scripts.Script):
    section = "dimensions"
    sorting_priority = 100

    def __init__(self):
        self.dimensions = {}

    def title(self):
        return "Resolution Ratio Grid"

    def show(self, is_img2img):
        return scripts.AlwaysVisible

    def after_component(self, component, **kwargs):
        elem_id = kwargs.get("elem_id") or getattr(component, "elem_id", None)
        tab = "img2img" if self.is_img2img else "txt2img"
        if elem_id in (f"{tab}_width", f"{tab}_height"):
            self.dimensions[elem_id] = component

    def ui(self, is_img2img):
        tab = "img2img" if is_img2img else "txt2img"

        gr.HTML(
            value=f"""
<details class="rrg-panel" data-tab="{tab}" open>
    <summary>
        <span>Resolution Ratio Grid</span>
        <span class="rrg-current"><span data-rrg-manual hidden>Manual</span>
            <output data-rrg-current aria-label="Current width and height"></output></span>
    </summary>
    <div class="rrg-body">
        <div class="rrg-settings">
            <div class="rrg-field">
                <label for="rrg-base-{tab}">Base size</label>
                <div class="rrg-stepper">
                    <button type="button" data-adjust="-64" aria-label="Decrease base size">−</button>
                    <input id="rrg-base-{tab}" type="number" min="512" max="2880" step="64" value="1536">
                    <button type="button" data-adjust="64" aria-label="Increase base size">+</button>
                </div>
            </div>
            <div class="rrg-field">
                <label for="rrg-custom-{tab}">Custom ratio</label>
                <input id="rrg-custom-{tab}" type="text" value="16:10" spellcheck="false">
            </div>
        </div>
        <div class="rrg-buttons" role="group" aria-label="Size presets">
            {buttons("base", ((1024, "1K"), (1536, "1.5K"), (2048, "2K"), (2880, "4K")))}
            <button type="button" data-swap aria-label="Swap width and height" title="Swap width and height">⇄</button>
        </div>
        <div class="rrg-align">
            <span id="rrg-align-label-{tab}">Align</span>
            <div class="rrg-buttons" role="group" aria-labelledby="rrg-align-label-{tab}">
                {buttons("align", ((step, f"÷{step}") for step in (64, 32, 16, 8)))}
            </div>
        </div>
        <fieldset>
            <legend>Standard</legend>
            <div class="rrg-buttons">
                {buttons("ratio", ((ratio, ratio) for ratio in (*STANDARD_RATIOS, "Custom")))}
            </div>
        </fieldset>
        <fieldset>
            <legend>Legacy (1024 buckets)</legend>
            <div class="rrg-buttons">{buttons("ratio", ((ratio, ratio) for ratio in LEGACY_RATIOS))}</div>
        </fieldset>
        <div data-rrg-status role="status" hidden></div>
    </div>
</details>
""",
            elem_id=f"resolution_ratio_grid_{tab}",
        )

        for component in self.dimensions.values():
            component.change(
                fn=None,
                js="resolutionRatioGridNativeChanged",
                inputs=[],
                outputs=[],
                queue=False,
                show_progress=False,
            )

        return []
