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

function getMesh(mesh) {
    const outputMesh = {};
    const centeredRegex = /^\/mesh\/centered-(\d+)x(\d+).xml$/;
    if (centeredRegex.test(mesh)) {
        const match = centeredRegex.exec(mesh);
        outputMesh.width = match[1];
        outputMesh.height = match[2];
        outputMesh.x = -outputMesh.width/2;
        outputMesh.y = -outputMesh.height/2;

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
    outputMesh.render = (img, x, y) => {
        if (!img.complete) return;
        ctx.drawImage(img, x+outputMesh.x, y+outputMesh.y, outputMesh.width, outputMesh.height);
    }
    outputMesh.collide = (x, y, x2, y2) => {
        const bounds = [x+outputMesh.x, y+outputMesh.y, outputMesh.width, outputMesh.height];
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
    drawUnknown(c);
    //drawUnknown({name:"mouse", x:mousePos[0], y:mousePos[1]});
    if (c.visual) {
        const mat = await getJson(c.visual.material);
        const mesh = getMesh(c.visual.mesh);
        const tex = await getImg(c.visual.texstage);
        mesh.render(tex, c.x, c.y);

        if ((mouseClicked && c.action) || c.effects.mouseIn || c.effects.mouseOut) {
            const mouseCollide = mesh.collide(c.x,c.y,...mousePos);
            if (!c.mouseIn && mouseCollide && c.effects.mouseIn) {
                activateEffect(c,c.effects.mouseIn);
            }
            if (c.mouseIn && !mouseCollide && c.effects.mouseOut) {
                activateEffect(c,c.effects.mouseOut);
            }
            if (mouseClicked && c.action)
                c.action();
            c.mouseIn = mouseCollide;
        }
        //if (!c.mouseIn)
        //console.log(mat,mesh,tex);
        //debugger;
    }
}

