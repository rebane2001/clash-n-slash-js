function lerp(a, b, t) {
    return (a*(1-t)) + (b*t);
}

function deg2rad(deg) {
    return (deg * Math.PI) / 180.0;
}