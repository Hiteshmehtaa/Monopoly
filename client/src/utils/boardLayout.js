export function getTileCoordinates(index) {
  const size = 10;
  let row = 0;
  let col = 0;

  if (index <= 10) {
    row = size - 1;
    col = size - 1 - index;
  } else if (index <= 20) {
    row = size - 1 - (index - 10);
    col = 0;
  } else if (index <= 30) {
    row = 0;
    col = index - 20;
  } else {
    row = index - 30;
    col = size - 1;
  }

  return { row, col };
}

export function getTokenStyle(index, seat = 0) {
  const { row, col } = getTileCoordinates(index);
  const slotOffsets = [
    { x: 22, y: 22 },
    { x: 50, y: 22 },
    { x: 22, y: 50 },
    { x: 50, y: 50 },
  ];
  const offset = slotOffsets[seat % slotOffsets.length];

  return {
    left: `calc(${col} * 10% + ${offset.x}px)`,
    top: `calc(${row} * 10% + ${offset.y}px)`,
  };
}

