let guiJson;
let screen = [];

function activateEffect(component,effect) {
    effect.active = true;
    effect.startTime = Date.now();
    if (effect.visual)
        component.visual = effect.visual;
    if (effect.xposition)
        component.x = effect.xposition;
    if (effect.yposition)
        component.y = effect.yposition;
    if (effect.zposition)
        component.z = effect.zposition;
    return effect;
}

function initGuiComponent(c) {
    c.x = c?.x ?? 0;
    c.y = c?.y ?? 0;
    c.z = c?.z ?? 0;
    c.created = Date.now();
    if (c.effects)
        c.effects.filter(e=>e.name=="create").forEach(e=>activateEffect(c,e));
}

async function setGui(path) {
    guiJson = await getJson("gui/mainscreen.xml");
    const components = guiJson.screen.rootcomponent.components;
    components.forEach(c => initGuiComponent(c));
    screen = components
}

async function main() {
    setupCanvas();
    setGui("gui/mainscreen.xml");
    console.log(await xmlToJson(await getXml("gui/mainscreen.xml")));
    requestAnimationFrame(render);
}

async function render() {
    beginFrame();
    for (const component of screen) {
        if (component.effects) {
            component.effects.filter(e=>e.active).forEach(e=>{
                if (!e.movement) return;
                const timeEnd = e.movement.timeend ?? 0;
                // todo: fix case where 0/0 == NaN
                const t = Math.min((Date.now() - e.startTime) / timeEnd, 1);
                if (e.movement.ybegin || e.movement.yend)
                    component.y = lerp(e.movement.ybegin??e.movement.yend,e.movement.yend??e.movement.ybegin,t);
                if (e.movement.xbegin || e.movement.xend)
                    component.x = lerp(e.movement.xbegin??e.movement.xend,e.movement.xend??e.movement.xbegin,t);
                if (t == 1) e.active = false;
            })
        }
    }
    const sortedScreen = screen.toSorted((a, b) => a.z - b.z);
    for (const component of sortedScreen) {
        await drawComponent(component);
    }
    mouseClicked = false;
    requestAnimationFrame(render);
}

window.onload = () => main();