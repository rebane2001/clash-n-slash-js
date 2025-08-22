async function runLogic(obj) {
	if (obj.lifeTime != 0) {
		if (obj.lifeTime < Date.now()-obj.created) {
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
	} else {
		if (obj.velocity) {
			const angle = Math.atan2(obj.x, obj.y) + Math.PI/2;
			obj.x += Math.cos(angle)*obj.velocity*timeDeltaF;
    	    obj.y += -Math.sin(angle)*obj.velocity*timeDeltaF;
		}
	}
	obj.lastTick = Date.now();
}