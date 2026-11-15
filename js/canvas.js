let canvas;
let ctx;
const DEFAULT_RES_X = 800;
const DEFAULT_RES_Y = 600;
let canvasScale = 1;
let canvasXOff = 0;
let canvasYOff = 0;

function resetCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx = canvas.getContext("2d");
    const xAspect = canvas.width/DEFAULT_RES_X;
    const yAspect = canvas.height/DEFAULT_RES_Y;
    canvasScale = Math.min(xAspect, yAspect);
    ctx.scale(canvasScale,canvasScale);
    canvasXOff = (DEFAULT_RES_X + ((xAspect>yAspect)?xAspect/yAspect*DEFAULT_RES_X-DEFAULT_RES_X:0))/2;
    canvasYOff = (DEFAULT_RES_Y + ((xAspect<yAspect)?yAspect/xAspect*DEFAULT_RES_Y-DEFAULT_RES_Y:0))/2;
    ctx.translate(canvasXOff, canvasYOff);
}

let mousePos = [0,0];
let mouseDown = false;
let mouseClicked = false;

function mouseMoveE(e) {
    mousePos = [e.clientX, e.clientY].map((e,i)=>e/canvasScale-[canvasXOff,canvasYOff][i]);
}
function mouseDownE(e) {
    mouseDown = true;
}
function mouseUpE(e) {
    mouseDown = false;
    mouseClicked = true;
}

function setupCanvas() {
    canvas = document.querySelector("canvas");
    canvas.addEventListener("mousemove", (e) => mouseMoveE(e));
    canvas.addEventListener("mousedown", (e) => mouseDownE(e));
    canvas.addEventListener("mouseup", (e) => mouseUpE(e));
    window.addEventListener("resize", (e) => resetCanvas());
    resetCanvas();
}

function beginFrame() {
    // todo: this is wrong for very wide/tall screens
    ctx.clearRect(-DEFAULT_RES_X,-DEFAULT_RES_Y,DEFAULT_RES_X<<1,DEFAULT_RES_Y<<1);
}

function drawUnknown(c) {
    ctx.font = "16px serif";
    ctx.fillText(c.name, c.x, c.y);
}

function colorize(img, color) {
    const w = img.width;
    const h = img.height;
    const oCanvas = new OffscreenCanvas(w, h);
    const oCtx = oCanvas.getContext("2d");
    oCtx.fillStyle = color;
    oCtx.fillRect(0, 0, w, h);
    oCtx.globalCompositeOperation = "multiply";
    oCtx.drawImage(img, 0, 0);
    oCtx.globalCompositeOperation = "destination-in";
    oCtx.drawImage(img, 0, 0);
    return oCanvas;
}

async function getMesh(mesh) {
    const CENTERED_MESHES = {
        "/mesh/bg.xml": [800,600],
        "/mesh/homeplanet/small/01/planet.xml": [128,128],
    }
    if (mesh == "/mesh/none.xml") {
        return {
            width: 0,
            height: 0,
            x: 0,
            y: 0,
            collide: ()=>false,
            collideTex: ()=>false,
            render: ()=>0,
        }
    }
    let outputMesh = {};
    const centeredRegex = /^\/mesh\/centered-(\d+)x(\d+)-?(fliph.|.)xml$/;
    if (centeredRegex.test(mesh)) {
        const match = centeredRegex.exec(mesh);
        outputMesh.width = parseFloat(match[1]);
        outputMesh.height = parseFloat(match[2]);
        outputMesh.x = -outputMesh.width/2;
        outputMesh.y = -outputMesh.height/2;
        if (match[3] == "fliph.") {
            outputMesh.x += outputMesh.width;
            outputMesh.width = -outputMesh.width;
        }
    }
    if (CENTERED_MESHES[mesh]) {
        outputMesh.width = CENTERED_MESHES[mesh][0];
        outputMesh.height = CENTERED_MESHES[mesh][1];
        outputMesh.x = -outputMesh.width/2;
        outputMesh.y = -outputMesh.height/2;
    }
    const caskRegex = /^\/mesh\/cask\/(.*).xml$/;
    const caskResult = caskRegex.exec(mesh);
    if (caskResult) {
        outputMesh.width = 32;
        outputMesh.height = 32;
        outputMesh.x = -16;
        outputMesh.y = -16;
        // todo: idk if the getjson here is a good idea - maybe preload?
        // we slice off 4, cuz it starts with 0xFF where the FF is the alpha
        outputMesh.color = "#" + (await getJson(mesh)).mesh.vertices[0].color.slice(4);
    }
    if (!outputMesh.width) {
        console.warn(`Unknown mesh: ${mesh}`);
        outputMesh = {
            width: 128,
            height: 128,
            x: 0,
            y: 0,
        };
    }
    outputMesh.render = (img, c) => {
        if (!img) return;
        if (!img.complete) return;
        if (!img.naturalWidth) return;
        const x = c.x;
        const y = c.y;
        //ctx.drawImage(img, x+outputMesh.x*c.zoomX+c.orbitX, y+outputMesh.y*c.zoomY+c.orbitY, outputMesh.width*c.zoomX, outputMesh.height*c.zoomY);
        ctx.save();
        let zoomX = c.zoomX;
        let zoomY = c.zoomY;
        // todo: dont hardcode
        // todo: also implement in collide
        if (c.z == 1600) {
            zoomX /= 3.45;
            zoomY /= 3.45;
        }
        ctx.translate(x+outputMesh.x*zoomX+c.orbitX, y+outputMesh.y*zoomY+c.orbitY);
        //ctx.strokeStyle = "#F003";
        //ctx.strokeRect(0,0,outputMesh.width*zoomX, outputMesh.height*zoomY);
        if (c.rot || c?.props?.targeted) {
            let rotAmount = c.rot ?? 0;
            if (c?.props?.targeted) {
                rotAmount -= Math.atan2(x,y);
            }
            ctx.translate(outputMesh.width*zoomX/2,outputMesh.height*zoomY/2);
            ctx.rotate(rotAmount);
            ctx.translate(-outputMesh.width*zoomX/2,-outputMesh.height*zoomY/2);
        }
        //ctx.strokeRect(0,0,outputMesh.width*zoomX, outputMesh.height*zoomY);
        if (outputMesh.color) {
            // we might want to consider caching these
            img = colorize(img, outputMesh.color);
        }
        ctx.drawImage(img, 0, 0, outputMesh.width*zoomX, outputMesh.height*zoomY);
        ctx.restore();
    }
    outputMesh.collide = (c, [x2,y2]) => {
        const x = c.x;
        const y = c.y;
        const bounds = [x-c.width/2*c.zoomX+c.orbitX, y-c.height/2*c.zoomY+c.orbitY, c.width*c.zoomX, c.height*c.zoomY];
        //ctx.fillStyle = "red";
        //ctx.fillRect(...bounds);
        //console.table([bounds,[x2>=bounds[0],x2<bounds[0]+bounds[2],y2>=bounds[1],y2<bounds[1]+bounds[3]]]);
        return (x2>=bounds[0]&&x2<bounds[0]+bounds[2]&&y2>=bounds[1]&&y2<bounds[1]+bounds[3]);
    }
    outputMesh.collideTex = (c, [x2,y2]) => {
        const x = c.x;
        const y = c.y;
        const bounds = [x+outputMesh.x*c.zoomX, y+outputMesh.y*c.zoomY, outputMesh.width*c.zoomX, outputMesh.height*c.zoomY];
        //console.table([bounds,[x2>=bounds[0],x2<bounds[0]+bounds[2],y2>=bounds[1],y2<bounds[1]+bounds[3]]]);
        return (x2>=bounds[0]&&x2<bounds[0]+bounds[2]&&y2>=bounds[1]&&y2<bounds[1]+bounds[3]);
    }
    //return (img, x, y) => ctx.drawImage(img, x-width/2, y-height/2, width, height);
    return outputMesh;
}

// function meshRenderer(mesh) {
//     if (mesh.format.colors.count != 1)
//         console.warn("format has unknown colors", mesh.format.colors);
//     if (mesh.format.textures.count != 1)
//         console.warn("format has unknown textures", mesh.format.textures);
//     if (mesh.primitive != "trianglestrip")
//         console.warn("format has unknown primitive", mesh.primitive);
//     if (mesh.vertices.verte != "trianglestrip")
//         console.warn("format has unknown primitive", mesh.primitive);
//     return (img,x,y)=>ctx.drawImage()
// }

async function drawComponent(c) {
    
    //drawUnknown({name:"mouse", x:mousePos[0], y:mousePos[1]});
    if (c.visual?.length) {
        for (const visual of c.visual) {
            const mat = visual.material?(await getJson(visual.material)):null;
            const mesh = await getMesh(visual.mesh);
            //const tex = visual.texstage?(await getImg(visual.texstage)):null;
            let tex = null
            if (visual.texstage) {
                let texName = visual.texstage;
                if ("animationfps" in visual) {
                    const begin = parseInt(visual.animationbegin);
                    const end = parseInt(visual.animationend);
                    const fps = parseFloat(visual.animationfps);
                    const framesElapsed = Math.floor((Date.now()-c.created)/1000*fps);
                    const currentFrame = framesElapsed%(end-begin+1);
                    texName = texName.replace("%04d", currentFrame.toString().padStart(4,0));
                }
                tex = await getImg(texName);
            }
            mesh.render(tex, c);

            // todo: not sure if for every visual
            if ((mouseClicked && c.action) || c.effects.find(e=>e.name=="mousein") || c.effects.find(e=>e.name=="mouseout")) {
                const mouseCollide = mesh.collide(c,mousePos);
                if (!c.mouseIn && mouseCollide && c.effects.find(e=>e.name=="mousein")) {
                    activateEffect(c,c.effects.find(e=>e.name=="mousein"));
                }
                if (c.mouseIn && !mouseCollide && c.effects.find(e=>e.name=="mouseout")) {
                    activateEffect(c,c.effects.find(e=>e.name=="mouseout"));
                }
                if (mouseClicked && mouseCollide && c.action)
                    c.action();
                c.mouseIn = mouseCollide;
            }
        }
    }
    if (c.caption) {
        ctx.font = "16px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(getString(c.caption), c.x, c.y);
    }
    if (!c.visual?.length) drawUnknown(c);
}

