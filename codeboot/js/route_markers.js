const RouteMarkers = {
	colors: ['#60ead0', '#c7aeff'],

	draw(ctx, x, y, size, index) {
		const color = this.colors[index];
		ctx.save();
		ctx.beginPath();
		ctx.arc(x, y, size * 0.43, 0, Math.PI * 2);
		ctx.fillStyle = '#14213a';
		ctx.fill();
		ctx.strokeStyle = color;
		ctx.lineWidth = size * 0.09;
		ctx.stroke();
		ctx.fillStyle = color;
		ctx.font = `800 ${size * 0.53}px sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(index === 0 ? 'A' : 'B', x, y + size * 0.025);
		ctx.restore();
	}
};
