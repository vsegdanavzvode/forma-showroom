export const product = {
  name: "Кресло Lounge",
  price: 18900,
  model: `${import.meta.env.BASE_URL}models/loungeChairRelax.obj`,
  materials: `${import.meta.env.BASE_URL}models/loungeChairRelax.mtl`,
};

export const colors = [
  { id: "terracotta", name: "Терракота", hex: "#d98156" },
  { id: "olive", name: "Оливковый", hex: "#7d8b67" },
  { id: "stone", name: "Серый", hex: "#9b9e9d" },
] as const;

export type ColorId = (typeof colors)[number]["id"];
export type CartItem = { colorId: ColorId; quantity: number };

export function formatPrice(value: number) {
  return `${new Intl.NumberFormat("ru-RU").format(value)} сом`;
}
