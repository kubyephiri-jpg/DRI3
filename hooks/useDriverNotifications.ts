import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot, query, updateDoc, where, writeBatch } from 'firebase/firestore';
import { firestore } from '@/config/firebase';

export interface DriverNotification {
  id: string;
  title: string;
  body: string;
  kind?: string; // 'direct' | 'broadcast' | 'score' | 'system'
  read?: boolean;
  replyAllowed?: boolean;
  reply?: { text: string; at: number };
  createdAtMs: number;
}

/** One live list for the bell, the Settings > Notifications card and the Settings badge. */
export function useDriverNotifications(uid: string | null) {
  const [items, setItems] = useState<DriverNotification[]>([]);
  const [popup, setPopup] = useState<DriverNotification | null>(null);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    seen.current = null;
    if (!uid) { setItems([]); return; }
    const q = query(collection(firestore, 'notifications'), where('uid', '==', uid), where('app', '==', 'driver'));
    return onSnapshot(q, (snap) => {
      const list: DriverNotification[] = snap.docs.map((d) => {
        const x: any = d.data();
        const ts = x.createdAt?.toMillis ? x.createdAt.toMillis() : Number(x.createdAt) || 0;
        return { id: d.id, title: x.title || 'Aletwende', body: x.body || '', kind: x.kind, read: x.read === true, replyAllowed: x.replyAllowed === true, reply: x.reply, createdAtMs: ts };
      }).sort((a, b) => b.createdAtMs - a.createdAtMs);
      setItems(list);
      // "A message from Aletwende" pop-up: any NEW personal message, plus an unread one waiting at start-up.
      const known = seen.current;
      const direct = list.filter((n) => n.kind === 'direct' && !n.read);
      if (known === null) {
        if (direct[0]) setPopup(direct[0]);
      } else {
        const fresh = direct.find((n) => !known.has(n.id));
        if (fresh) setPopup(fresh);
      }
      seen.current = new Set(list.map((n) => n.id));
    }, () => {});
  }, [uid]);

  const unread = useMemo(() => items.filter((n) => !n.read).length, [items]);

  const markAllRead = useCallback(async () => {
    const pending = items.filter((n) => !n.read);
    if (!pending.length) return;
    // optimistic so both badges (bell + settings) clear at the same moment
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      const batch = writeBatch(firestore);
      pending.forEach((n) => batch.update(doc(firestore, 'notifications', n.id), { read: true }));
      await batch.commit();
    } catch { /* snapshot will correct us */ }
  }, [items]);

  const sendReply = useCallback(async (id: string, text: string) => {
    await updateDoc(doc(firestore, 'notifications', id), { reply: { text: text.trim(), at: Date.now() }, read: true });
  }, []);

  return { items, unread, popup, dismissPopup: () => setPopup(null), markAllRead, sendReply };
}
