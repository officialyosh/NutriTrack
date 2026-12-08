import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { addCustomReward, buyItem, deleteCustomReward, equipItem, redeemCustomReward } from '@/core/engine';
import { levelFromXp } from '@/core/leveling';
import { SHOP, type ShopSlot } from '@/core/shop';
import { Avatar } from '@/components/Avatar';
import { confirm } from '@/components/confirm';
import { Button, Card, Empty, Field, Row, Screen, Segmented, T } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

type Tab = ShopSlot | 'custom';

export default function Shop() {
  const g = useGame((s) => s.game);
  const [tab, setTab] = useState<Tab>('frame');
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState('');
  const lvl = levelFromXp(g.totalXp).level;
  const items = SHOP.filter((i) => i.slot === tab);

  return (
    <Screen title="Shop" subtitle="NUR MIT VERDIENTEN COINS – KEIN ECHTGELD" right={<Pressable onPress={() => router.back()}><Text style={{ color: C.cyan, fontWeight: '700' }}>Fertig</Text></Pressable>}>
      <Card>
        <Row gap={14}>
          <Avatar size={64} />
          <View style={{ flex: 1 }}><Text style={{ color: C.sub }}>Dein Guthaben</Text><Text style={{ color: C.amber, fontSize: 28, fontWeight: '900' }}>◉ {fmt(g.coins)}</Text></View>
        </Row>
      </Card>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'frame', label: 'Rahmen' }, { value: 'avatar', label: 'Figur' }, { value: 'badge', label: 'Badge' }, { value: 'animation', label: 'Effekt' }, { value: 'consumable', label: 'Items' }, { value: 'custom', label: 'Eigene' }]} />

      {tab !== 'custom' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {items.map((i) => {
            const owned = g.inventory.owned.includes(i.id);
            const equipped = (Object.values(g.inventory.equipped) as string[]).includes(i.id);
            const locked = !!i.minLevel && lvl < i.minLevel;
            return (
              <View key={i.id} style={{ width: '48%', backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: equipped ? C.cyan : C.border, padding: 14, alignItems: 'center' }}>
                <View style={{ width: 60, height: 60, borderRadius: 30, borderWidth: i.slot === 'frame' ? 3 : 0, borderColor: i.color, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, marginBottom: 8 }}>
                  <Text style={{ fontSize: 28, color: C.text }}>{i.slot === 'frame' ? '' : i.preview}</Text>
                </View>
                <Text style={{ color: C.text, fontWeight: '800', textAlign: 'center' }}>{i.name}</Text>
                {i.slot === 'consumable' ? <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginTop: 2 }}>Schützt einen verpassten Tag deiner Serie · Besitz: {g.inventory.streakFreezes}</Text> : null}
                <View style={{ marginTop: 10, alignSelf: 'stretch' }}>
                  {i.slot !== 'consumable' && owned ? (
                    <Button small variant={equipped ? 'ghost' : 'subtle'} title={equipped ? 'Ausgerüstet' : 'Ausrüsten'} disabled={equipped} onPress={() => run((s) => equipItem(s, i.id))} />
                  ) : locked ? (
                    <Button small variant="subtle" title={`🔒 Level ${i.minLevel}`} disabled onPress={() => {}} />
                  ) : (
                    <Button small title={`◉ ${fmt(i.price)}`} disabled={g.coins < i.price} onPress={() => run((s) => buyItem(s, i.id))} />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <>
          <Card>
            <Text style={{ color: C.sub, marginBottom: 10 }}>Definiere echte Belohnungen für dich selbst – z. B. „Cheat Meal“ oder „Neues Spiel“ – und löse sie mit Coins ein.</Text>
            <Field label="BELOHNUNG" value={title} onChangeText={setTitle} placeholder="z. B. Kinoabend" />
            <Field label="PREIS" value={cost} onChangeText={setCost} numeric suffix="◉" placeholder="300" />
            <Button title="Belohnung anlegen" disabled={!title.trim() || !Number(cost)} onPress={() => { run((s) => addCustomReward(s, title, Number(cost))); setTitle(''); setCost(''); }} />
          </Card>
          {T.h2('Deine Belohnungen')}
          {g.inventory.customRewards.length ? g.inventory.customRewards.map((r) => (
            <Card key={r.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontWeight: '800' }}>🎁 {r.title}</Text>
                  <Text style={{ color: C.dim, fontSize: 12 }}>{r.redeemed.length}× eingelöst</Text>
                </View>
                <Button small title={`◉ ${fmt(r.cost)}`} disabled={g.coins < r.cost} onPress={() => confirm('Einlösen?', `${r.title} für ${r.cost} Coins einlösen.`, () => run((s) => redeemCustomReward(s, r.id)))} />
              </Row>
              <Pressable onPress={() => confirm('Löschen?', r.title, () => run((s) => deleteCustomReward(s, r.id)))} style={{ marginTop: 8 }}><Text style={{ color: C.red, fontSize: 12 }}>Löschen</Text></Pressable>
            </Card>
          )) : <Empty text="Noch keine eigenen Belohnungen." />}
        </>
      )}
    </Screen>
  );
}
