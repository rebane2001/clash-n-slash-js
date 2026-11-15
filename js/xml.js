const cachedXml = new Map();
const cachedJson = new Map();
const cachedImg = new Map();
const cachedSnd = new Map();

const DATA_FOLDER = "data/";

async function getXml(path) {
    if (cachedXml.has(path)) return cachedXml.get(path);
    const parser = new DOMParser();
    const xmlText = await (await fetch(DATA_FOLDER + path)).text();
    const parsed = parser.parseFromString(xmlText, "application/xml");
    cachedXml.set(path, parsed)
    return parsed;
}

function xmlToJson(xml) {
    const json = {};
    const attributeNames = xml?.getAttributeNames?.();
    if (attributeNames) {
        attributeNames.forEach(a => json[a] = xml.getAttribute(a));
        if (!xml.children.length && xml.textContent.length)
            json["value"] = xml.textContent;
    }
    for (const x of [...xml.children]) {
        const getObjectName = x.getAttribute("name")?.length;
        const nodeName = getObjectName?x.getAttribute("name"):x.nodeName;
        if (getObjectName) x.removeAttribute("name");
        // if (x.getAttributeNames().length)
        //     console.warn(xml, "has attributes");
        if (["hierarchy"].includes(xml.nodeName) && nodeName == "object") {
            json["objects"] = [...(json["objects"]??[]), xmlToJson(x)];
            continue;
        }
        if (["rootcomponent", "component"].includes(xml.nodeName) && nodeName == "component") {
            json["components"] = [...(json["components"]??[]), xmlToJson(x)];
            continue;
        }
        if (["level"].includes(xml.nodeName) && nodeName == "schedule") {
            json["scheduled"] = [...(json["scheduled"]??[]), xmlToJson(x)];
            continue;
        }
        if (["level"].includes(xml.nodeName) && ["enableshipup","enableweapon","disableplanetupgrade","disableshipupgrade"].includes(nodeName)) {
            json[nodeName] = [...(json[nodeName]??[]), xmlToJson(x)];
            continue;
        }
        if (["object"].includes(xml.nodeName) && ["shard", "visual"].includes(nodeName)) {
            json[nodeName] = [...(json[nodeName]??[]), xmlToJson(x)];
            continue;
        }
        if (["effects", "vertices","indices","bullets"].includes(nodeName)) {
            json[nodeName] = [...x.children].map(e=>xmlToJson(e));
            continue;
        }
        if (nodeName in json)
            console.warn("overwrote", nodeName, "in", json, xml);
        json[nodeName] = (x.children.length || x?.getAttributeNames()?.length) ? xmlToJson(x) : x.textContent;
    }
    return json;
}

async function getJson(path) {
    if (cachedJson.has(path)) return JSON.parse(cachedJson.get(path));
    const xml = await getXml(path);
    const j = JSON.stringify(xmlToJson(xml));
    cachedJson.set(path, j)
    return JSON.parse(j);
}

async function getImg(path) {
    if (cachedImg.has(path)) return cachedImg.get(path);
    const img = new Image();
    img.src = DATA_FOLDER + path.replace(".dds", ".png");
    cachedImg.set(path, img);
    // await new Promise((resolve, reject) => {
    //     img.onload = () => resolve(img.height)
    //     img.onerror = reject
    // });
    return img;
}

async function getSnd(path) {
    if (cachedSnd.has(path)) return cachedSnd.get(path);
    const snd = new Audio();
    snd.src = DATA_FOLDER + path;
    cachedSnd.set(path, snd);
    // await new Promise((resolve, reject) => {
    //     snd.onload = () => resolve(snd.height)
    //     snd.onerror = reject
    // });
    return snd;
}

function recursiveStringBuild(obj, tree, last) {
    let strings = [];
    Object.entries(last).forEach(([k,v]) => {
        const newTree = [...tree, k];
        if (typeof v == 'string') {
            strings.push(["$" + newTree.join("."),v]);
        } else {
            strings = [...strings, ...recursiveStringBuild(obj, newTree, v)];
        }
    });
    return strings;   
}

let GAME_STRINGS = {};
async function loadStrings() {
    const data = await getJson("language/English-1252.xml");
    const strings = {Language:{Default:data["hierarchy"]["English"]}};
    GAME_STRINGS = Object.fromEntries(recursiveStringBuild(strings, [], strings));
}

function getString(s) {
    if (GAME_STRINGS[s])
        return GAME_STRINGS[s];
    return s.split("$").map((e,i)=>[GAME_STRINGS["$"+e.split(" ")[0]]??((i?"$":"")+e.split(" ")[0]),...e.split(" ").slice(1)].join(" ")).join("");
}

async function preLoadAll(){
    console.log("Getting preload lists...");
    const preloadListXmls = ["bullets.xml","fonts.xml","materials.xml","meshes.xml","objects.xml","shaders.xml","textures.xml","weapons.xml"];
    let preloadLists = await Promise.all(preloadListXmls.map(e=>getJson("preload/" + e)));
    preloadLists = preloadLists.map(e=>e.hierarchy.objects.map(x=>x.value)).flat();
    console.log("Preloading...");
    await Promise.all(preloadLists.map(e=>e.split(".").at(-1)=="xml"?getJson(e):getImg(e)));
    console.log("Preload complete!");
}