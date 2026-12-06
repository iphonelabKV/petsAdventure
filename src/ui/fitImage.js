/**
 * Escala una imagen para que entre en (maxWidth × maxHeight) sin deformarla.
 * Para pixel art usa pasos enteros cuando agranda, así no se ven píxeles irregulares.
 */
export function fitImage(image, maxWidth, maxHeight) {
  const ratio = Math.min(maxWidth / image.width, maxHeight / image.height);
  const scale = ratio >= 1 ? Math.floor(ratio) : ratio;
  image.setScale(scale);
  return image;
}
