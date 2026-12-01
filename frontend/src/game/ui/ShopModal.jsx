import React, { useState } from 'react';
import { SHOP_GROUPS, SHOP_NAME } from '../content/shopItems';
import HarborActivityDialog from './HarborActivityDialog';

const RECEIPTS = {
  bought: 'Đã mua', equipped: 'Đã trang bị', unequipped: 'Đã tháo',
  owned: 'Đã có trong túi', insufficient: 'Bạn chưa đủ Xu.',
  unavailable: 'Chưa kết nối được với ví của bạn. Hãy thử lại.',
  pending: 'Đang xử lý giao dịch trước đó.', invalid: 'Không thể thực hiện với vật phẩm này.',
};

export default function ShopModal({ shop, balance, availability, onAction, onClose }) {
  const [pending, setPending] = useState(null);
  const [message, setMessage] = useState('');

  async function transact(item, action) {
    setPending(item.id);
    try {
      const status = await onAction(item.id, action);
      setMessage(['bought', 'equipped', 'unequipped', 'owned'].includes(status)
        ? `${RECEIPTS[status]} · ${item.name}` : RECEIPTS[status]);
    } catch {
      setMessage(RECEIPTS.unavailable);
    } finally {
      setPending(null);
    }
  }

  return (
    <HarborActivityDialog titleId="harbor-shop-title" title={SHOP_NAME} onClose={onClose}>
      <p className="harbor-shop-balance">
        {availability === 'ready' ? `Số dư · ${balance} Xu` : availability === 'loading' ? 'Đang tải ví Xu…' : RECEIPTS.unavailable}
      </p>
      <p className="harbor-shop-receipt" role="status">{message}</p>
      {SHOP_GROUPS.map(({ name, items }) => (
        <section className="harbor-shop-group" key={name}>
          <h3>{name}</h3>
          <ul className="harbor-activity-list harbor-shop-list">
            {items.map((item) => {
              const owned = shop.owned[item.id];
              const equipped = shop.equipped[item.slot] === item.id;
              const action = !owned ? 'buy' : equipped ? 'unequip' : 'equip';
              const caption = pending === item.id ? 'Đang xử lý…' : !owned ? `Mua · ${item.price} Xu` : equipped ? 'Tháo' : 'Trang bị';
              const disabled = availability !== 'ready' || Boolean(pending) || (!owned && balance < item.price);
              return (
                <li key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.detail}</p>
                    {(equipped || (owned && !item.slot)) && <small>Đang dùng</small>}
                  </div>
                  {(!owned || item.slot) && <button type="button" className="harbor-emote-btn"
                    disabled={disabled} onClick={() => transact(item, action)} aria-label={`${caption} · ${item.name}`}>{caption}</button>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </HarborActivityDialog>
  );
}
