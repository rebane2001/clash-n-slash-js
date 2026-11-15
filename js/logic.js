async function runLogic(obj) {
	if (obj.lifetime != 0) {
		if (obj.lifetime < Date.now()-obj.created) {
			obj.delete = true;
			return;
		}
	}
	const timeDelta = Date.now() - obj.lastTick;
	const timeDeltaF = timeDelta/1000;
	if (obj.player) {
		const moveAngle = Math.atan2(obj.x - mousePos[0], obj.y - mousePos[1]) + Math.PI/2;
		obj.x += Math.cos(moveAngle)*obj.velocity*timeDeltaF*15;
    	obj.y += -Math.sin(moveAngle)*obj.velocity*timeDeltaF*15;
    	obj.rot = -moveAngle  + Math.PI/2;

		const angle = Math.atan2(obj.x, obj.y) - Math.PI/2;
		// this radius is probably used for collisions and stuff instead
		//const radius = parseFloat(obj.radius)+64;
		const radius = levelData.shiporbitradius;
		obj.x = Math.cos(angle)*radius;
    	obj.y = -Math.sin(angle)*radius;
    	obj.visual[0]
	} else if (obj.bullet) {
		if (obj.velocity) {
			const angle = obj.angle - Math.PI/2;
			obj.x += Math.cos(angle)*obj.velocity*timeDeltaF;
    	    obj.y += -Math.sin(angle)*obj.velocity*timeDeltaF;
		}
		// collision detection
		/*
		// the 100 is just randomly hardcoded, don't trust it (todo)
		const potentialCollisions = gameObjects.filter(o => o.obj && !o.bullet && !o.player && Math.abs(o.x-obj.x) < 100 & Math.abs(o.y-obj.y) < 100);
		const confirmedCollisions = [];
		for (const pt of potentialCollisions) {
			let isCollide = false;
			for (const visual of pt.visual) {
				const mesh = await getMesh(visual.mesh);
				isCollide = mesh.collideTex(pt, [obj.x, obj.y]);
				if (isCollide)
					break;
			}
			if (isCollide)
				confirmedCollisions.push(pt);
		}
		*/
		const confirmedCollisions = gameObjects.filter(o => o.obj && !o.bullet && !o.player && Math.sqrt((o.x-obj.x)**2+(o.y-obj.y)**2) <= +(obj?.radius??0) + +(o?.radius??0));
		if (confirmedCollisions.length) {
			const o = confirmedCollisions[0];
			o.damage -= obj.damage;
			// might wanna move that to the logic part actually
			// so we can play death animations and shit
			if (o.damage<=0)
				o.delete=true;
			obj.delete = true;
		}
	} else {
		if (obj.velocity && obj.orbitradius) {
			const angle = Math.atan2(obj.x, obj.y) + Math.PI/2;
			obj.x += Math.cos(angle)*obj.velocity*timeDeltaF;
    	    obj.y += -Math.sin(angle)*obj.velocity*timeDeltaF;
		}
	}
	obj.lastTick = Date.now();
}