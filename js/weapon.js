let clipRemain = 0;
let lastShot = 0;
let reloadDone = 0; // isReloading = reloadDone > Date.now()
let currentWeapon;

async function reloadWeapon() {
	reloadDone = Date.now() + +currentWeapon.reload;
	const snd = await getSnd("/sound/reload.wav");
	snd.volume = sfxVol;
	snd.play();
}

async function processWeapon() {
	// temp hardcode
	if (!currentWeapon) {
		currentWeapon = (await getJson("weapon/shrapnel1.xml")).weapon;
		clipRemain = currentWeapon.clipsize;
	}
	const weapon = currentWeapon;
	if (!clipRemain && reloadDone <= Date.now())
		clipRemain = weapon.clipsize;
	if (mouseDown && clipRemain && (Date.now()-lastShot) > parseInt(weapon.cooldown)) {
		// shoot weapon
		lastShot = Date.now();
		// todo flash effect
		// todo bullet trail
		// todo recoil/recover
		const snd = await getSnd(weapon.sound);
		snd.volume = sfxVol;
		snd.play();
		for (const bullet of weapon.bullets) {
			const gameObj = initGuiComponent((await getJson(bullet.source)).object);
			const player = gameObjects.find(o=>o.player);
			gameObj.x = player.x;
			gameObj.y = player.y;
        	gameObj.bullet = true;
        	gameObj.obj = true;
			gameObj.angle = Math.atan2(mousePos[0]-player.x,mousePos[1]-player.y) + +(bullet?.rotate ?? 0);
			gameObjects.push(gameObj);
		}
		clipRemain--;
		if (!clipRemain)
			await reloadWeapon();
	}
}