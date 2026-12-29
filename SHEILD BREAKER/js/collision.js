export function rectanglesOverlap(first, second) {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

export function circlesOverlap(first, second) {
  const radiusSum = first.radius + second.radius;
  const deltaX = first.x - second.x;
  const deltaY = first.y - second.y;
  return deltaX * deltaX + deltaY * deltaY <= radiusSum * radiusSum;
}

export function circleIntersectsRectangle(circle, rectangle) {
  const closestX = Math.min(rectangle.x + rectangle.width, Math.max(rectangle.x, circle.x));
  const closestY = Math.min(rectangle.y + rectangle.height, Math.max(rectangle.y, circle.y));
  const deltaX = circle.x - closestX;
  const deltaY = circle.y - closestY;
  return deltaX * deltaX + deltaY * deltaY <= circle.radius * circle.radius;
}

export function pointInRectangle(point, rectangle) {
  return (
    point.x >= rectangle.x &&
    point.x <= rectangle.x + rectangle.width &&
    point.y >= rectangle.y &&
    point.y <= rectangle.y + rectangle.height
  );
}

export function clampCircleToBounds(circle, bounds) {
  const clampAxis = (position, minimum, maximum) => {
    if (minimum > maximum) return (minimum + maximum) / 2;
    return Math.min(maximum, Math.max(minimum, position));
  };
  const minimumX = bounds.x + circle.radius;
  const maximumX = bounds.x + bounds.width - circle.radius;
  const minimumY = bounds.y + circle.radius;
  const maximumY = bounds.y + bounds.height - circle.radius;

  return {
    x: clampAxis(circle.x, minimumX, maximumX),
    y: clampAxis(circle.y, minimumY, maximumY),
  };
}