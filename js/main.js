let guiJson;
let sfxVol = 0.1;
let gameObjects = [];
let levelData = {};
let schedule = [];
let screenType = "mainscreen";
const ACTIONS = {
    "mainscreen": {
        highscorebutton: ()=>alert("high scroe"),
    }
}

function activateEffect(component,effect) {
    if (effect.movement)
        effect.movement.active = true;
    if (effect.zoom)
        effect.zoom.active = true;
    effect.startTime = Date.now();
    if (effect.visual)
        component.visual = [...(component.visual??[]),effect.visual];
    if (effect.xposition)
        component.x = parseFloat(effect.xposition);
    if (effect.yposition)
        component.y = parseFloat(effect.yposition);
    if (effect.zposition)
        component.z = parseFloat(effect.zposition);
    if (effect.xscale)
        component.zoomX = parseFloat(effect.xscale);
    if (effect.yscale)
        component.zoomY = parseFloat(effect.yscale);
    if (effect.zscale)
        component.zoomZ = parseFloat(effect.zscale);
    return effect;
}

function initGuiComponent(c) {
    c.x = c?.x ?? 0;
    c.y = c?.y ?? 0;
    c.z = c?.z ?? 0;
    c.orbitX = 0;
    c.orbitY = 0;
    c.orbitZ = 0;
    c.zoomX = c?.zoomX ?? 1;
    c.zoomY = c?.zoomY ?? 1;
    c.zoomZ = c?.zoomZ ?? 1;
    c.created = Date.now();
    c.lastTick = Date.now();
    c.action = ACTIONS[screenType]?.[c?.name];
    if (c.effects)
        c.effects.filter(e=>e.name=="create").forEach(e=>activateEffect(c,e));
    return c;
}

async function setGui(path) {
    guiJson = await getJson(path);
    const components = guiJson?.screen?.rootcomponent?.components;
    components.forEach(c => initGuiComponent(c));
    gameObjects = components;
}

function expandSchedule(scheduled) {
    const sched = [];
    scheduled.forEach(s=>{
        // todo: should we have randomness here?
        const timeDelta = s.endtime - s.begintime;
        // temp lyra
        // if (s.object.includes("cask"))
        //     s.begintime = 0;
        const count = parseInt(s.count);
        for (let i = 0; i<count; i++) {
            const obj = {
                object: s.object,
                props: {},
                orbitradius: parseFloat(s.orbitradius),
                time: timeDelta/Math.max(1,count-1)*i+parseInt(s.begintime),
            }
            if ("zoom" in s)
                obj.props.zoom = true;
            if ("targeted" in s)
                obj.props.targeted = true;
            sched.push(obj);    
        }
    });
    return sched;
}

async function setLevel(path) {
    levelJson = await getJson(path);
    const components = levelJson.level.effects.map(e=>({effects:[{...e,name:"create"}],name:e.name}));
    components.forEach(c => initGuiComponent(c));
    schedule = expandSchedule(levelJson.level.scheduled);
    //components.forEach(c => activateEffect(c, c.effects[0]));
    gameObjects = components;
    const planet = (await getJson("object/homeplanet/planet01.xml")).object;
    planet.effects.at(-1).name="create";
    initGuiComponent(planet);
    planet.obj = true;
    gameObjects.push(planet);
    const ship = initGuiComponent((await getJson(`object/${levelJson.level.ship}.xml`)).object);
    ship.obj = true;
    ship.player = true;
    gameObjects.push(ship);
    levelData.levelStart = Date.now();
    levelData.shiporbitradius = levelJson.level.shiporbitradius;
    levelData.planetradius = levelJson.level.planetradius;
    document.title = getString(levelJson.level.name);
}

async function main() {
    setupCanvas();
    await loadStrings();
    //await setGui("gui/mainscreen.xml");
    //await setGui("gui/comix/comix1-1.xml");
    //await setGui("gui/selectlevelscreen.xml");
    //await setGui("gui/victoryscreen.xml");
    //await setGui("level/mainmenu.xml");
    //await setLevel("level/mainmenu.xml");
    //await setLevel("level/original/001.xml");
    await setLevel("level/original/004.xml");
    requestAnimationFrame(render);
}

async function render() {
    beginFrame();
    const toSpawn = schedule.filter(e=>e.time<=(Date.now() - levelData.levelStart));
    for (const e of toSpawn) {
        const gameObj = initGuiComponent((await getJson(e.object)).object);
        const randomRad = Math.random()*2*Math.PI;
        if (e.orbitradius) {
            gameObj.x = Math.cos(randomRad)*e.orbitradius;
            gameObj.y = -Math.sin(randomRad)*e.orbitradius;
            gameObj.orbitradius = e.orbitradius;
        }
        gameObj.obj = true;
        gameObj.props = e.props;
        gameObjects.push(gameObj);
    }
    // todo: only when in a level
    await processWeapon();
    schedule = schedule.filter(e=>e.time>(Date.now() - levelData.levelStart));
    for (const component of gameObjects) {
        if (component.effects) {
            component.effects.filter(e=>e.movement?.active||e.zoom?.active).forEach(e=>{
                if (e.movement?.active) {
                    const timeEnd = e.movement.timeend ?? 0;
                    // todo: fix case where 0/0 == NaN
                    const t = Math.min((Date.now() - e.startTime) / timeEnd, 1);
                    if (e.movement.ybegin || e.movement.yend)
                        component.y = lerp(e.movement.ybegin??e.movement.yend,e.movement.yend??e.movement.ybegin,t);
                    if (e.movement.xbegin || e.movement.xend)
                        component.x = lerp(e.movement.xbegin??e.movement.xend,e.movement.xend??e.movement.xbegin,t);
                    if (t == 1) e.movement.active = false;
                }
                if (e.zoom?.active) {
                    const timeEnd = e.zoom.timeend ?? 0;
                    // todo: fix case where 0/0 == NaN
                    const t = Math.min((Date.now() - e.startTime) / timeEnd, 1);
                    if (e.zoom.ybegin || e.zoom.yend)
                        component.zoomY = lerp(e.zoom.ybegin??e.zoom.yend,e.zoom.yend??e.zoom.ybegin,t);
                    if (e.zoom.xbegin || e.zoom.xend)
                        component.zoomX = lerp(e.zoom.xbegin??e.zoom.xend,e.zoom.xend??e.zoom.xbegin,t);
                    if (e.zoom.zbegin || e.zoom.zend)
                        component.zoomZ = lerp(e.zoom.zbegin??e.zoom.zend,e.zoom.zend??e.zoom.zbegin,t);
                    if (t == 1) e.zoom.active = false;
                }
                if (e.orbit) {
                    // effect.target
                    const timePassed = Date.now() - e.startTime;
                }
            })
        }
        if (component.obj)
            await runLogic(component);
    }
    gameObjects = gameObjects.filter(e=>!e.delete);
    const sortedObjects = gameObjects.toSorted((a, b) => b.z - a.z);
    for (const component of sortedObjects) {
        await drawComponent(component);
    }
    mouseClicked = false;
    requestAnimationFrame(render);
}

window.onload = () => main();