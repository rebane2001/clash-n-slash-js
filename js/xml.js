const cachedXml = new Map();
const cachedJson = new Map();
const cachedImg = new Map();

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
        // if (x.getAttributeNames().length)
        //     console.warn(xml, "has attributes");
        if (xml.nodeName == "rootcomponent" && x.nodeName == "component") {
            json["components"] = [...(json["components"]??[]), xmlToJson(x)];
            continue;
        }
        if (["effects", "vertices","indices"].includes(x.nodeName)) {
            json[x.nodeName] = [...x.children].map(e=>xmlToJson(e));
            continue;
        }
        if (x.nodeName in json)
            console.warn("overwrote", x.nodeName, "in", json, xml);
        json[x.nodeName] = (x.children.length || x?.getAttributeNames()?.length) ? xmlToJson(x) : x.textContent;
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
    img.src = DATA_FOLDER + path;
    cachedImg.set(path, img);
    // await new Promise((resolve, reject) => {
    //     img.onload = () => resolve(img.height)
    //     img.onerror = reject
    // });
    return img;
}
