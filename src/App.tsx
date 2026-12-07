import { useEffect, useState } from "react";
import ProductViewer from "./components/ProductViewer";
import Cart from "./components/Cart";
import Icon from "./components/Icon";
import { colors, formatPrice, product } from "./data/product";
import type { CartItem, ColorId } from "./data/product";

const storageKey = "forma-shopping-cart-v1";

function readCart(): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return colors.flatMap((color) => {
      const item = saved.find(
        (value: unknown) =>
          typeof value === "object" &&
          value !== null &&
          "colorId" in value &&
          value.colorId === color.id,
      );
      if (
        !item ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      )
        return [];
      return [{ colorId: color.id, quantity: item.quantity }];
    });
  } catch {
    return [];
  }
}

export default function App() {
  const [selectedColor, setSelectedColor] = useState<ColorId>("terracotta");
  const [cartItems, setCartItems] = useState<CartItem[]>(readCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const color = colors.find((item) => item.id === selectedColor)!;
  const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cartItems));
    } catch {
      /* The cart also works without browser storage. */
    }
  }, [cartItems]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function addToCart() {
    const existing = cartItems.find((item) => item.colorId === selectedColor);
    if (existing?.quantity === 99) {
      setNotice("В корзине уже 99 кресел этого цвета.");
      return;
    }
    setCartItems((items) =>
      existing
        ? items.map((item) =>
            item.colorId === selectedColor
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...items, { colorId: selectedColor, quantity: 1 }],
    );
    setNotice(`Кресло добавлено в корзину. Цвет: ${color.name.toLowerCase()}.`);
  }

  function changeQuantity(colorId: ColorId, delta: number) {
    setCartItems((items) =>
      items.map((item) =>
        item.colorId === colorId
          ? {
              ...item,
              quantity: Math.min(99, Math.max(1, item.quantity + delta)),
            }
          : item,
      ),
    );
  }

  return (
    <>
      <a className="skip-link" href="#product">
        К товару
      </a>
      <header className="site-header" id="top">
        <div className="header-inner">
          <a href="#top" className="brand" aria-label="Forma — главная">
            forma<span>.</span>
          </a>
          <nav aria-label="Навигация">
            <a href="#product">Товар</a>
            <a href="#details">Характеристики</a>
          </nav>
          <button
            className="cart-toggle"
            onClick={() => setCartOpen(true)}
            aria-label={`Открыть корзину. Товаров: ${count}`}
          >
            <Icon name="bag" size={19} />
            <span>Корзина</span>
            <span className="cart-count">{count}</span>
          </button>
        </div>
      </header>

      <main className="page-shell">
        <div className="breadcrumb">
          <span>Мебельный шоурум</span>
          <span aria-hidden="true">/</span>
          <span>Кресла</span>
        </div>
        <div className="product-layout" id="product">
          <ProductViewer color={color.hex} />
          <section className="product-info" aria-labelledby="product-title">
            <p className="eyebrow">ДЛЯ ГОСТИНОЙ И НЕ ТОЛЬКО</p>
            <h1 id="product-title">
              Кресло <span>Lounge</span>
            </h1>
            <p className="product-description">
              Для любимой книги, неспешного кофе и вечера, который никуда не
              торопится.
            </p>
            <p className="product-price">{formatPrice(product.price)}</p>
            <fieldset className="color-picker">
              <legend>
                Цвет обивки <span>{color.name}</span>
              </legend>
              <div className="color-options">
                {colors.map((item) => (
                  <label
                    className={`color-option ${item.id === selectedColor ? "selected" : ""}`}
                    key={item.id}
                    title={item.name}
                  >
                    <input
                      type="radio"
                      name="upholstery"
                      value={item.id}
                      checked={item.id === selectedColor}
                      onChange={() => setSelectedColor(item.id)}
                    />
                    <span
                      className="color-swatch"
                      style={{ backgroundColor: item.hex }}
                    >
                      {item.id === selectedColor && (
                        <Icon name="check" size={19} />
                      )}
                    </span>
                    <span className="sr-only">{item.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="primary-button add-button" onClick={addToCart}>
              <Icon name="bag" />
              <span>В корзину</span>
            </button>
            <div className="cart-notice" role="status" aria-live="polite">
              {notice && (
                <>
                  <Icon name="check" size={16} />
                  <span>{notice}</span>
                  <button
                    className="text-button"
                    onClick={() => setCartOpen(true)}
                  >
                    Открыть
                  </button>
                </>
              )}
            </div>
            <div className="product-note">
              <Icon name="cube" size={22} />
              <p>
                Рассмотрите перед выбором
                <span>Покрутите кресло и выберите подходящий цвет.</span>
              </p>
            </div>
          </section>
        </div>

        <section
          className="details-section"
          id="details"
          aria-labelledby="details-title"
        >
          <div className="details-copy">
            <p className="eyebrow">ПРОСТАЯ ФОРМА. СВОЙ ХАРАКТЕР.</p>
            <h2 id="details-title">
              Небольшая пауза
              <br />в привычном дне.
            </h2>
            <p>
              Мягкое сиденье, высокая спинка и подставка для ног. Кресло можно
              поставить рядом с диваном или выделить для него отдельный уголок.
            </p>
          </div>
          <div className="specifications">
            <h3>О кресле</h3>
            <dl>
              <div>
                <dt>Тип</dt>
                <dd>Кресло для отдыха</dd>
              </div>
              <div>
                <dt>Посадочных мест</dt>
                <dd>Одно</dd>
              </div>
              <div>
                <dt>Обивка</dt>
                <dd>Мягкая, {color.name.toLowerCase()}</dd>
              </div>
              <div>
                <dt>Подлокотники</dt>
                <dd>Мягкие</dd>
              </div>
              <div>
                <dt>Подставка для ног</dt>
                <dd>Есть</dd>
              </div>
              <div>
                <dt>Основание</dt>
                <dd>На ножках</dd>
              </div>
            </dl>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <a className="brand footer-brand" href="#top">
            forma<span>.</span>
          </a>
          <p>
            Учебная витрина · Вадим
            <br />
            <span>Название и цена товара — демонстрационные.</span>
          </p>
          <a
            className="model-credit"
            href="https://kenney.nl/assets/furniture-kit"
            target="_blank"
            rel="noreferrer"
          >
            3D-модель: Kenney · CC0
          </a>
        </div>
      </footer>
      <Cart
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onQuantity={changeQuantity}
        onRemove={(colorId) =>
          setCartItems((items) =>
            items.filter((item) => item.colorId !== colorId),
          )
        }
      />
    </>
  );
}
