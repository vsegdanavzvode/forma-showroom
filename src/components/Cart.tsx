import { useEffect, useRef } from "react";
import { colors, formatPrice, product } from "../data/product";
import type { CartItem, ColorId } from "../data/product";
import Icon from "./Icon";

type CartProps = {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onQuantity: (colorId: ColorId, delta: number) => void;
  onRemove: (colorId: ColorId) => void;
};

export default function Cart({
  open,
  items,
  onClose,
  onQuantity,
  onRemove,
}: CartProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <dialog
      className="cart-dialog"
      ref={dialogRef}
      aria-labelledby="cart-title"
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="cart-panel">
        <header className="cart-header">
          <h2 id="cart-title">
            Корзина <span>{count}</span>
          </h2>
          <button
            className="icon-button"
            aria-label="Закрыть корзину"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        {items.length === 0 ? (
          <div className="cart-empty">
            <Icon name="bag" size={42} />
            <h3>В корзине пока пусто</h3>
            <p>Выберите цвет кресла и добавьте его в корзину.</p>
            <button className="primary-button" onClick={onClose}>
              Посмотреть кресло
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => {
                const color = colors.find(
                  (value) => value.id === item.colorId,
                )!;
                return (
                  <article className="cart-item" key={item.colorId}>
                    <div className="cart-thumbnail">
                      <img
                        src={`${import.meta.env.BASE_URL}models/preview.png`}
                        alt="Кресло Lounge"
                        width="80"
                        height="100"
                      />
                    </div>
                    <div className="cart-item-info">
                      <h3>{product.name}</h3>
                      <p className="cart-color">
                        <span style={{ backgroundColor: color.hex }} />
                        {color.name}
                      </p>
                      <strong>
                        {formatPrice(product.price * item.quantity)}
                      </strong>
                      <div className="cart-item-actions">
                        <div className="quantity-control">
                          <button
                            className="icon-button"
                            aria-label={`Уменьшить количество: ${color.name}`}
                            disabled={item.quantity === 1}
                            onClick={() => onQuantity(item.colorId, -1)}
                          >
                            <Icon name="minus" size={15} />
                          </button>
                          <span aria-label="Количество">{item.quantity}</span>
                          <button
                            className="icon-button"
                            aria-label={`Увеличить количество: ${color.name}`}
                            disabled={item.quantity === 99}
                            onClick={() => onQuantity(item.colorId, 1)}
                          >
                            <Icon name="plus" size={15} />
                          </button>
                        </div>
                        <button
                          className="text-button remove-button"
                          onClick={() => onRemove(item.colorId)}
                          aria-label={`Удалить из корзины: ${color.name}`}
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <footer className="cart-summary">
              <p>
                <span>Итого</span>
                <strong>{formatPrice(count * product.price)}</strong>
              </p>
              <button className="primary-button" onClick={onClose}>
                Продолжить просмотр
              </button>
              <small>Учебная витрина. Покупка и оплата не оформляются.</small>
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
