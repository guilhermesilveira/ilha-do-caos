// Lateral markings are shared by the selection preview and Phaser textures.
export function drawCar(c, car) {
  c.fillStyle = '#101a24'; c.fillRect(0,7,7,11); c.fillRect(25,7,7,11); c.fillRect(0,32,7,12); c.fillRect(25,32,7,12);
  c.fillStyle = car.dark; c.fillRect(5,3,22,43);
  c.fillStyle = car.color; c.fillRect(7,1,18,44); c.fillRect(4,7,24,32);
  c.fillStyle = '#eaf5d6'; c.fillRect(7,3,6,3); c.fillRect(20,3,5,3);
  c.fillStyle = '#25434c'; c.fillRect(8,15,16,10); c.fillRect(9,34,14,6);
  c.fillStyle = '#a6d4cb'; c.fillRect(9,15,14,3);
  c.fillStyle = '#fff4cb';
  for (const x of [4,25]) {
    if (car.decal === 'bolt') { c.fillRect(x,20,3,5); c.fillRect(x,26,3,6); c.fillRect(x+1,24,2,3); }
    if (car.decal === 'stripes') for (let y=20;y<35;y+=6) c.fillRect(x,y,3,3);
    if (car.decal === 'checks') for (let y=18;y<36;y+=4) { c.fillRect(x,y,2,2); c.fillRect(x+1,y+2,2,2); }
  }
  c.fillStyle = '#ff7b72'; c.fillRect(7,42,5,3); c.fillRect(20,42,5,3);
}

export function carSVG(car, side = false) {
  if (!side) {
    const marks = [4,25].map(x => car.decal === 'bolt' ? `<path d="M${x} 20h3v6h-1v6h-2v-6h1z"/>` : car.decal === 'stripes' ? `<path d="M${x} 20h3v3h-3zm0 6h3v3h-3zm0 6h3v3h-3z"/>` : car.decal === 'checks' ? `<path d="M${x} 18h2v2h-2zm1 2h2v2h-2zm-1 2h2v2h-2zm1 2h2v2h-2zm-1 2h2v2h-2zm1 2h2v2h-2zm-1 2h2v2h-2zm1 2h2v2h-2z"/>` : '').join('');
    return `<svg viewBox="0 0 32 48" aria-hidden="true" shape-rendering="crispEdges"><path fill="#101a24" d="M0 7h7v11H0zm25 0h7v11h-7zM0 32h7v12H0zm25 0h7v12h-7z"/><path fill="${car.dark}" d="M5 3h22v43H5z"/><path fill="${car.color}" d="M7 1h18v44H7zM4 7h24v32H4z"/><path fill="#eaf5d6" d="M7 3h6v3H7zm13 0h5v3h-5z"/><path fill="#25434c" d="M8 15h16v10H8zM9 34h14v6H9z"/><path fill="#a6d4cb" d="M9 15h14v3H9z"/><g fill="#fff4cb">${marks}</g><path fill="#ff7b72" d="M7 42h5v3H7zm13 0h5v3h-5z"/></svg>`;
  }
  const stamp = car.decal === 'bolt' ? '<path d="M49 25h12l-7 8h8L44 45l6-12h-8z"/>' : car.decal === 'stripes' ? '<path d="M38 25h6l-7 17h-6zm14 0h6l-7 17h-6zm14 0h6l-7 17h-6z"/>' : car.decal === 'checks' ? '<path d="M36 26h6v6h-6zm12 0h6v6h-6zm12 0h6v6h-6zM42 32h6v6h-6zm12 0h6v6h-6zm12 0h6v6h-6zM36 38h6v6h-6zm12 0h6v6h-6zm12 0h6v6h-6z"/>' : '';
  return `<svg viewBox="0 0 108 58" aria-hidden="true" shape-rendering="crispEdges"><path fill="${car.dark}" d="M5 25h13l14-17h41l13 17h15v22H5z"/><path fill="${car.color}" d="M5 27h96v17H5zM33 10h38l12 17H20z"/><path fill="#25434c" d="M35 13h15v12H25zm20 0h14l9 12H55z"/><path fill="#a6d4cb" d="M35 13h15v3H32zm20 0h14l2 3H55z"/><path fill="#fff4cb" d="M4 28h8v5H4z"/><path fill="#ff7b72" d="M96 28h6v5h-6z"/><g fill="#fff4cb">${stamp}</g><path fill="#111b23" d="M17 37h18v17H17zm58 0h18v17H75z"/><path fill="#87968f" d="M21 41h10v9H21zm58 0h10v9H79z"/></svg>`;
}
