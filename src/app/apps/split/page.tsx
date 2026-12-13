'use client'

import { useEffect, useMemo, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import PopupModal from "@/components/PopupModal";
import DropdownSelect from "@/components/DropdownSelect";
import {
  balances, expenseEffect, formatMoney, newId, parseMoney, parseMoneyOrZero, payersOf, personIsUsed, settleUp, shareText, totalSpent,
  type Contribution, type Entry, type Expense, type Group, type Person,
} from "@/utils/splitUtils";

const STORAGE_KEY = 'split-bills-v1';

const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";
const btnPrimary = "px-3 py-1.5 text-sm rounded-md bg-accent_color_hover text-accent_contrast disabled:opacity-40";
const field = "w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active";
const card = "border border-border_color rounded-lg bg-field_color p-4";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

function loadGroups(): Group[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SplitPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    setGroups(loadGroups());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  }, [groups, loaded]);

  const open = groups.find(g => g.id === openId) ?? null;

  const updateGroup = (id: string, fn: (g: Group) => Group) =>
    setGroups(gs => gs.map(g => (g.id === id ? fn(g) : g)));

  if (open) {
    return (
      <GroupView
        group={open}
        onBack={() => setOpenId(null)}
        onChange={fn => updateGroup(open.id, fn)}
        onDelete={() => { setGroups(gs => gs.filter(g => g.id !== open.id)); setOpenId(null); }}
      />
    );
  }

  return (
    <GroupList
      loaded={loaded}
      groups={groups}
      onOpen={setOpenId}
      onCreate={name => {
        const g: Group = { id: newId(), name, people: [], entries: [], createdAt: new Date().toISOString() };
        setGroups(gs => [g, ...gs]);
        setOpenId(g.id);
      }}
    />
  );
}

// ---------- Group list ----------

function GroupList({ loaded, groups, onOpen, onCreate }: {
  loaded: boolean; groups: Group[]; onOpen: (id: string) => void; onCreate: (name: string) => void;
}) {
  const [name, setName] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    onCreate(n);
    setName('');
  };

  return (
    <div className="w-full">
      <Topnav>
        <HelpButton className="ml-auto" />
      </Topnav>
      <Container className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[40rem] flex flex-col gap-5">
          <BackLink href="/apps" label="Apps" className="-mb-3" />
          <h1 className="sr-only">Split Bills</h1>
          <p className="text-sm opacity-70">
            Keep track of shared costs, for a trip, a dinner or the house, and see exactly who needs to pay whom.{' '}
            New here? Tap <b>?</b> at the top for a quick guide.
          </p>

          <form onSubmit={submit} className={`${card} flex flex-col gap-2`}>
            <label htmlFor="new-group" className="text-sm font-medium">Start a new group</label>
            <div className="flex gap-2">
              <input
                id="new-group"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Goa trip, Monthly groceries"
                maxLength={60}
                className={field}
              />
              <button type="submit" className={btnPrimary} disabled={!name.trim()}>Create</button>
            </div>
          </form>

          {!loaded ? (
            <p className="text-center opacity-70">Loading…</p>
          ) : groups.length === 0 ? (
            <p className="text-center text-sm opacity-60 py-6">No groups yet. Create one above to get started.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {groups.map(g => {
                const pending = settleUp(balances(g)).length;
                return (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(g.id)}
                      className={`${card} w-full text-left flex items-center justify-between gap-3 md:hover:bg-field_hover`}
                    >
                      <span className="flex flex-col">
                        <span className="text-lg font-semibold">{g.name}</span>
                        <span className="text-sm opacity-70">
                          {g.people.length} {g.people.length === 1 ? 'person' : 'people'} · {formatMoney(totalSpent(g))} spent
                        </span>
                      </span>
                      <span className="text-sm whitespace-nowrap opacity-80">
                        {g.entries.length === 0 ? 'No expenses' : pending === 0 ? 'All settled' : `${pending} to settle`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Container>
    </div>
  );
}

// ---------- One group ----------

function GroupView({ group, onBack, onChange, onDelete }: {
  group: Group; onBack: () => void; onChange: (fn: (g: Group) => Group) => void; onDelete: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [newPerson, setNewPerson] = useState('');
  const [personError, setPersonError] = useState('');

  const nameOf = useMemo(() => {
    const m = new Map(group.people.map(p => [p.id, p.name]));
    return (id: string) => m.get(id) ?? 'Someone';
  }, [group.people]);

  const bal = useMemo(() => balances(group), [group]);
  const transfers = useMemo(() => settleUp(bal), [bal]);
  const enoughPeople = group.people.length >= 2;

  const addPerson = (e: React.FormEvent) => {
    e.preventDefault();
    const n = newPerson.trim();
    if (!n) return;
    if (group.people.some(p => p.name.toLowerCase() === n.toLowerCase())) {
      setPersonError(`${n} is already in this group.`);
      return;
    }
    onChange(g => ({ ...g, people: [...g.people, { id: newId(), name: n }] }));
    setNewPerson('');
    setPersonError('');
  };

  const removePerson = (p: Person) =>
    onChange(g => ({ ...g, people: g.people.filter(x => x.id !== p.id) }));

  const addEntry = (entry: Entry) => onChange(g => ({ ...g, entries: [entry, ...g.entries] }));

  const removeEntry = (entry: Entry) => {
    const what = entry.kind === 'expense' ? `"${entry.title}"` : 'this payment';
    if (window.confirm(`Delete ${what}? Balances will be recalculated.`)) {
      onChange(g => ({ ...g, entries: g.entries.filter(e => e.id !== entry.id) }));
    }
  };

  const markPaid = (t: { from: string; to: string; amount: number }) =>
    addEntry({ kind: 'payment', id: newId(), from: t.from, to: t.to, amount: t.amount, date: new Date().toISOString() });

  return (
    <div className="w-full">
      <Topnav>
        <HelpButton className="ml-auto" />
      </Topnav>

      <Container className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[40rem] flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <BackLink onClick={onBack} label="All groups" />
            <h1 className="text-2xl font-semibold break-words">{group.name}</h1>
          </div>

          {/* People */}
          <section className={card} aria-labelledby="people-h">
            <h2 id="people-h" className="font-semibold mb-1">People</h2>
            {!enoughPeople && (
              <p className="text-sm opacity-70 mb-3">Add at least two people who share the costs.</p>
            )}
            {group.people.length > 0 && (
              <ul className="flex flex-wrap gap-2 mb-3">
                {group.people.map(p => {
                  const used = personIsUsed(group, p.id);
                  return (
                    <li key={p.id} className="flex items-center gap-1 pl-3 pr-1 py-1 border border-border_color rounded-full bg-main_background text-sm">
                      {p.name}
                      <button
                        type="button"
                        onClick={() => removePerson(p)}
                        disabled={used}
                        title={used ? 'Used in expenses, so it can’t be removed' : `Remove ${p.name}`}
                        aria-label={`Remove ${p.name}`}
                        className="w-6 h-6 rounded-full md:hover:bg-field_hover disabled:opacity-30"
                      >
                        ×
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <form onSubmit={addPerson} className="flex gap-2">
              <input
                value={newPerson}
                onChange={e => { setNewPerson(e.target.value); setPersonError(''); }}
                placeholder="Name"
                aria-label="New person's name"
                maxLength={40}
                className={field}
              />
              <button type="submit" className={btn} disabled={!newPerson.trim()}>Add person</button>
            </form>
            {personError && <p role="alert" className="text-xs text-red-500 mt-1">{personError}</p>}
          </section>

          {enoughPeople && (
            <>
              {/* Who pays whom */}
              <section className={card} aria-labelledby="settle-h">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 id="settle-h" className="font-semibold">Who pays whom</h2>
                  <button type="button" className={btnPrimary} onClick={() => setShowAdd(true)}>+ Add expense</button>
                </div>
                {group.entries.length === 0 ? (
                  <p className="text-sm opacity-70">No expenses yet. Tap <b>+ Add expense</b> when someone pays for something.</p>
                ) : transfers.length === 0 ? (
                  <p className="text-sm">Everyone is settled up. Nobody owes anything.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {transfers.map(t => (
                      <li key={`${t.from}-${t.to}`} className="flex items-center justify-between gap-3 p-3 rounded-md bg-main_background border border-border_color">
                        <span>
                          <b>{nameOf(t.from)}</b> pays <b>{nameOf(t.to)}</b>{' '}
                          <span className="font-semibold whitespace-nowrap">{formatMoney(t.amount)}</span>
                        </span>
                        <button type="button" className={btn} onClick={() => markPaid(t)}>Mark paid</button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Balances */}
              {group.entries.length > 0 && (
                <section className={card} aria-labelledby="bal-h">
                  <h2 id="bal-h" className="font-semibold mb-3">Balances</h2>
                  <ul className="flex flex-col divide-y divide-border_color">
                    {group.people.map(p => {
                      const v = bal.get(p.id) ?? 0;
                      return (
                        <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                          <span>{p.name}</span>
                          {v > 0 ? <span className="text-green-600">gets back {formatMoney(v)}</span>
                            : v < 0 ? <span className="text-red-600">owes {formatMoney(-v)}</span>
                              : <span className="opacity-60">settled</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="text-xs opacity-60 mt-2">Total spent: {formatMoney(totalSpent(group))}</p>
                </section>
              )}

              {/* History */}
              {group.entries.length > 0 && (
                <section className={card} aria-labelledby="hist-h">
                  <h2 id="hist-h" className="font-semibold mb-3">History</h2>
                  <ul className="flex flex-col divide-y divide-border_color">
                    {group.entries.map(e => (
                      <li key={e.id} className="flex items-start justify-between gap-3 py-2.5">
                        {e.kind === 'expense' ? (
                          <span className="flex flex-col">
                            <span className="font-medium">{e.title} <span className="font-semibold">· {formatMoney(e.amount)}</span></span>
                            <span className="text-xs opacity-70">{describeExpense(e, nameOf, group.people.length)}</span>
                          </span>
                        ) : (
                          <span className="flex flex-col">
                            <span className="font-medium">{nameOf(e.from)} paid {nameOf(e.to)} <span className="font-semibold">· {formatMoney(e.amount)}</span></span>
                            <span className="text-xs opacity-70">Settle-up payment</span>
                          </span>
                        )}
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="text-xs opacity-60">{shortDate(e.date)}</span>
                          <button
                            type="button"
                            onClick={() => removeEntry(e)}
                            aria-label="Delete"
                            className="w-7 h-7 rounded-md md:hover:bg-field_hover opacity-70"
                          >
                            ×
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          {group.entries.some(e => e.kind === 'expense') && (
            <button
              type="button"
              className="self-start text-sm text-red-600 opacity-80 md:hover:opacity-100 mt-2"
              onClick={() => { if (window.confirm(`Delete the group "${group.name}" and all its expenses?`)) onDelete(); }}
            >
              Delete this group
            </button>
          )}
        </div>
      </Container>

      {showAdd && (
        <ExpenseForm
          people={group.people}
          onClose={() => setShowAdd(false)}
          onSave={exp => { addEntry(exp); setShowAdd(false); }}
        />
      )}
    </div>
  );
}

function describeExpense(e: Expense, nameOf: (id: string) => string, groupSize: number): string {
  const between = e.splitWith.length === groupSize
    ? `everyone (${e.splitWith.length})`
    : e.splitWith.map(nameOf).join(', ');
  const payers = payersOf(e);
  const paid = payers.length === 1
    ? `${nameOf(payers[0].id)} paid`
    : payers.map(p => `${nameOf(p.id)} paid ${formatMoney(p.amount)}`).join(', ');
  return `${paid} · split between ${between} · ${shareText(e.amount, e.splitWith.length)} share each`;
}

// ---------- Add expense ----------

function ExpenseForm({ people, onClose, onSave }: {
  people: Person[]; onClose: () => void; onSave: (e: Expense) => void;
}) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(people[0]?.id ?? '');
  // Several payers: each person's contribution as typed (empty = didn't pay).
  const [multi, setMulti] = useState(false);
  const [paidAmounts, setPaidAmounts] = useState<Record<string, string>>({});
  // Empty = split with everyone. Otherwise only the people picked.
  const [picked, setPicked] = useState<string[]>([]);
  const everyone = picked.length === 0;
  const splitWith = everyone ? people.map(p => p.id) : picked;
  const [tried, setTried] = useState(false);

  const paise = parseMoney(amount);
  const chip = "px-4 py-2 text-sm rounded border";
  const chipOn = "bg-accent_color_hover text-accent_contrast border-transparent";
  // Contributions in paise, in group order; null where the input isn't a valid amount.
  const contributions = people.map(p => ({ id: p.id, amount: parseMoneyOrZero(paidAmounts[p.id] ?? '') }));
  const badContribution = contributions.some(c => c.amount === null);
  const payers: Contribution[] = multi
    ? contributions.filter((c): c is Contribution => (c.amount ?? 0) > 0)
    : paidBy ? [{ id: paidBy, amount: paise ?? 0 }] : [];
  const paidTotal = payers.reduce((t, p) => t + p.amount, 0);
  const left = (paise ?? 0) - paidTotal;
  const payerIds = payers.map(p => p.id);

  const errors = {
    title: !title.trim() ? 'Say what it was for.' : '',
    amount: paise === null ? 'Enter an amount above 0.' : '',
    payers: !multi || paise === null ? ''
      : badContribution ? 'Amounts paid must be numbers of 0 or more.'
        : payers.length === 0 ? 'Enter how much each person paid.'
          : left > 0 ? `${formatMoney(left)} of the total isn’t assigned to anyone yet.`
            : left < 0 ? `The amounts paid add up to ${formatMoney(-left)} more than the total.` : '',
  };
  const valid = !errors.title && !errors.amount && !errors.payers;

  // Unpicking the last person falls back to everyone.
  const toggle = (id: string) =>
    setPicked(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!valid || paise === null) return;
    // Keep the group's order so the list reads naturally.
    const ordered = people.map(p => p.id).filter(id => splitWith.includes(id));
    // One contributor is saved the simple way, exactly like a single payer.
    const several = payers.length > 1;
    onSave({
      kind: 'expense', id: newId(), title: title.trim(), amount: paise, paidBy: payers[0]?.id ?? paidBy, splitWith: ordered,
      ...(several ? { payers } : {}),
      date: new Date().toISOString(),
    });
  };

  return (
    <PopupModal title="Add an expense" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4 pb-1" noValidate>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">What was it for?</span>
          <input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Dinner, Petrol, Hotel" maxLength={60} className={field} />
          {tried && errors.title && <span role="alert" className="text-xs text-red-500">{errors.title}</span>}
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">How much?</span>
          <span className="flex items-center border border-border_color rounded-md bg-field_color focus-within:border-border_active">
            <span className="pl-2 text-sm opacity-60">Rs</span>
            <input type="number" inputMode="decimal" min={0} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="w-full p-2 bg-transparent outline-none text-sm" />
          </span>
          {tried && errors.amount && <span role="alert" className="text-xs text-red-500">{errors.amount}</span>}
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Who paid?</legend>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium" aria-hidden="true">Who paid?</span>
            {/* Sliding toggle in the style of the Add / Edit switch, slimmed down to sit beside the title. */}
            <div role="group" aria-label="How it was paid" className="relative grid grid-cols-2 p-0.5 border border-border_active rounded-full select-none">
              <span
                className={`absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-full bg-accent_color_hover transition-transform duration-300 ease-out ${multi ? 'translate-x-full' : 'translate-x-0'}`}
                aria-hidden="true"
              />
              {([false, true] as const).map(m => (
                <button
                  key={String(m)}
                  type="button"
                  onClick={() => setMulti(m)}
                  aria-pressed={multi === m}
                  title={m ? 'Two or more people paid part of it' : 'One person paid the full amount'}
                  className={`relative z-10 px-4 py-1 text-xs font-medium rounded-full transition-colors duration-300 ${multi === m ? 'text-accent_contrast' : 'text-text_color opacity-70 md:hover:opacity-100'}`}
                >
                  {m ? 'Split' : 'Full'}
                </button>
              ))}
            </div>
          </div>
          <span className="text-xs opacity-70">
            {multi ? 'Two or more people each paid part of the bill.' : 'One person paid the full amount.'}
          </span>
          {!multi ? (
            <DropdownSelect aria-label="Who paid" value={paidBy} onChange={e => setPaidBy(e.target.value)}>
              {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </DropdownSelect>
          ) : (
            <>
              <ul className="flex flex-col gap-1.5">
                {people.map(p => (
                  <li key={p.id} className="flex items-center gap-2">
                    <label htmlFor={`paid-${p.id}`} className="flex-1 text-sm truncate">{p.name}</label>
                    <span className="w-36 shrink-0 flex items-center border border-border_color rounded-md bg-field_color focus-within:border-border_active">
                      <span className="pl-2 text-sm opacity-60">Rs</span>
                      <input
                        id={`paid-${p.id}`}
                        type="number" inputMode="decimal" min={0} step="0.01" placeholder="0"
                        value={paidAmounts[p.id] ?? ''}
                        onChange={e => setPaidAmounts(a => ({ ...a, [p.id]: e.target.value }))}
                        className="w-full p-2 bg-transparent outline-none text-sm"
                      />
                    </span>
                  </li>
                ))}
              </ul>
              {paise !== null && !badContribution && !(tried && errors.payers) && (
                <span className={`text-xs ${left === 0 ? 'text-green-600' : 'opacity-70'}`} aria-live="polite">
                  {left === 0 ? `✓ Adds up to ${formatMoney(paise)}`
                    : left > 0 ? `${formatMoney(left)} left to assign`
                      : `${formatMoney(-left)} too much`}
                </span>
              )}
              {tried && errors.payers && <span role="alert" className="text-xs text-red-500">{errors.payers}</span>}
              <span className="text-xs opacity-70">Leave empty anyone who didn’t pay. The amounts must add up to the total.</span>
            </>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium mb-1 flex items-center justify-between w-full">
            <span>Split equally between</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPicked([])}
              className={`${chip} ${everyone ? chipOn : 'border-border_color opacity-40'}`}
              aria-pressed={everyone}
            >
              Everyone
            </button>
            {people.map(p => {
              const on = picked.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={on}
                  className={`${chip} ${on ? chipOn : 'border-border_color md:hover:bg-field_hover'}`}
                >
                  {p.name}{payerIds.includes(p.id) && <span className="ml-1 text-xs opacity-70">(paid)</span>}
                </button>
              );
            })}
          </div>
          <span className="text-xs opacity-70">
            Pick everyone the cost was for, including whoever paid if they shared it too.
            Leave someone out only if it wasn’t for them.
          </span>
          {!everyone && payerIds.filter(id => !picked.includes(id)).map(id => (
            <span key={id} className="text-xs p-2 rounded border border-border_color bg-main_background">
              {people.find(p => p.id === id)?.name} paid but isn’t in the split, so the others will owe them
              {payerIds.length > 1 ? ' everything they paid' : ' the full amount'} (for example, they bought it for someone else).
            </span>
          ))}
          {paise !== null && splitWith.length > 0 && (
            <ExpensePreview
              amount={paise}
              splitCount={splitWith.length}
              // Who owes what is only known once the amounts paid add up to the total.
              effect={!errors.payers && left === 0 ? expenseEffect(paise, payers, splitWith) : null}
              people={people}
            />
          )}
        </fieldset>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={btn} onClick={onClose}>Cancel</button>
          <button type="submit" className={btnPrimary}>Save expense</button>
        </div>
      </form>
    </PopupModal>
  );
}

/** Bottom of the expense form: each share, then what this expense means for each person. */
function ExpensePreview({ amount, splitCount, effect, people }: {
  amount: number; splitCount: number; effect: Map<string, number> | null; people: Person[];
}) {
  const rows = effect ? people.filter(p => effect.has(p.id)) : [];
  return (
    <div className="flex flex-col gap-1.5 p-3 rounded-md border border-border_color bg-main_background" aria-live="polite">
      <span className="text-sm">
        Each share: <b>{shareText(amount, splitCount)}</b>
        {amount % splitCount !== 0 && <span className="text-xs opacity-60"> (split to the paisa)</span>}
      </span>
      {rows.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-sm">
          {rows.map(p => {
            const v = effect!.get(p.id) ?? 0;
            return (
              <li key={p.id} className="flex justify-between gap-3">
                <span>{p.name}</span>
                {v > 0 ? <span className="text-green-600">gets back {formatMoney(v)}</span>
                  : v < 0 ? <span className="text-red-600">owes {formatMoney(-v)}</span>
                    : <span className="opacity-60">even</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------- Help ----------

function HelpButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="How Split Bills works"
        title="How it works"
        className={`w-8 h-8 shrink-0 rounded border border-border_color bg-main_background md:hover:bg-field_hover font-semibold ${className}`}
      >
        ?
      </button>
      {open && (
        <PopupModal title="How Split Bills works" onClose={() => setOpen(false)}>
          <HelpContent />
        </PopupModal>
      )}
    </>
  );
}

function HelpSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="font-semibold">{title}</h3>
      <div className="text-sm leading-relaxed flex flex-col gap-1.5 opacity-90">{children}</div>
    </section>
  );
}

function Example({ children }: { children: React.ReactNode }) {
  return <div className="p-3 rounded border border-border_color bg-field_color text-sm leading-relaxed">{children}</div>;
}

function HelpContent() {
  return (
    <div className="flex flex-col gap-5 pb-2">
      <HelpSection title="The idea">
        <p>
          When people share costs, one person usually pays and the others owe them their part. Write down each cost here
          and the app works out who owes what, then tells you the simplest way to settle up.
        </p>
      </HelpSection>

      <HelpSection title="1. Make a group and add people">
        <p>
          A group is anything you share costs for: a trip, a dinner, the monthly house bills. Inside it, add everyone
          involved. You need at least two people before you can add expenses.
        </p>
        <p>
          You can remove a person only while they aren’t in any expense or payment. Once they are, removing them would
          make the numbers wrong.
        </p>
      </HelpSection>

      <HelpSection title="2. Add an expense">
        <p>Every time someone pays for something shared, tap <b>+ Add expense</b> and answer four questions:</p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li><b>What was it for?</b> A short name, like “Dinner” or “Petrol”.</li>
          <li><b>How much?</b> The full amount that was paid.</li>
          <li>
            <b>Who paid?</b> Whoever actually handed over the money. Leave the switch on <b>Full</b> when one person paid
            it all, or switch to <b>Split</b> when two or more people each paid part of it.
          </li>
          <li><b>Split equally between:</b> everyone the cost was <i>for</i>. The amount is divided equally between them.</li>
        </ul>
      </HelpSection>

      <HelpSection title="“Who paid” and “Split between” are different questions">
        <p>
          The person who paid is <b>not</b> automatically part of the split. If they shared the thing, they should be
          in the split too. They’ve already covered their own share, so the app only asks the others to pay them back.
        </p>
        <Example>
          <b>Ravi pays Rs 900 for dinner for Ravi, Anu and Sam.</b><br />
          Split between all three → each share is Rs 300.<br />
          Ravi already covered his own Rs 300, so Anu owes him Rs 300 and Sam owes him Rs 300.<br />
          Ravi gets back <b>Rs 600</b>.
        </Example>
        <p>
          <b>Everyone</b> is selected by default, so for most expenses you don’t need to change anything. Everyone who
          paid has <b>(paid)</b> next to their name so you can see them in the list.
        </p>
      </HelpSection>

      <HelpSection title="When two or more people paid">
        <p>
          Sometimes a bill is paid together, for example two people each put in part of the hotel bill. Under
          <b> Who paid?</b> switch from <b>Full</b> (one person paid it all) to <b>Split</b> and type how much each person paid. The amounts must add up to the
          total; the form shows how much is still left to assign.
        </p>
        <Example>
          <b>A Rs 3,000 hotel bill: Ravi pays Rs 2,000 and Anu pays Rs 1,000. It was for Ravi, Anu and Sam.</b><br />
          Each share is Rs 1,000.<br />
          Ravi paid Rs 1,000 more than his share, Anu paid exactly her share, Sam paid nothing.<br />
          So Sam owes Ravi <b>Rs 1,000</b>, and Anu owes nothing.
        </Example>
        <p>
          The <b>Full / Split</b> switch is only about <b>who paid</b>. Who the cost was <i>for</i> is still chosen
          under <b>Split equally between</b>, and the shares are worked out the same way.
        </p>
        <p>
          If someone paid part of the bill but it wasn’t for them, leave them out of <b>Split equally between</b>.
          They’ll get back everything they put in.
        </p>
      </HelpSection>

      <HelpSection title="When to leave someone out">
        <p>Pick specific people only when the cost wasn’t for the whole group. That includes the payer.</p>
        <Example>
          <b>Ravi buys two movie tickets for Rs 600 for Anu and Sam, but doesn’t go himself.</b><br />
          Paid by Ravi, split between Anu and Sam only → each owes Ravi <b>Rs 300</b>.
        </Example>
        <Example>
          <b>Anu pays Rs 400 for snacks that only Anu and Sam ate.</b><br />
          Paid by Anu, split between Anu and Sam → Sam owes Anu <b>Rs 200</b>. Ravi owes nothing for it.
        </Example>
        <p>
          Tapping a name switches <b>Everyone</b> off and greys it out. Tap <b>Everyone</b> again to go back to the
          whole group.
        </p>
      </HelpSection>

      <HelpSection title="3. Balances">
        <p>Balances add up every expense and payment in the group, for each person:</p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li><span className="text-green-600 font-medium">gets back</span>: they paid more than their share; others owe them.</li>
          <li><span className="text-red-600 font-medium">owes</span>: they paid less than their share.</li>
          <li><b>settled</b>: they’re even.</li>
        </ul>
        <p>All the “gets back” amounts always add up to all the “owes” amounts.</p>
      </HelpSection>

      <HelpSection title="4. Who pays whom">
        <p>
          Instead of everyone paying everyone back for every single expense, the app works out the <b>fewest payments</b>
          that settle the whole group.
        </p>
        <Example>
          If Anu owes Ravi Rs 300 and Ravi owes Anu Rs 100, you don’t need two payments. Anu just pays Ravi
          <b> Rs 200</b>.
        </Example>
        <p>
          When someone actually hands over the money (cash, UPI, anything), tap <b>Mark paid</b>. It’s recorded as a
          payment in History and the balances update. When nothing is left to pay, the group shows
          <b> Everyone is settled up</b>.
        </p>
        <p>
          <b>Mark paid</b> records the full amount shown, so tap it only once the whole amount has been paid. New
          expenses can be added at any time, and the list always shows what’s left to settle right now.
        </p>
      </HelpSection>

      <HelpSection title="5. Fixing mistakes">
        <p>
          Everything is listed in <b>History</b>, newest first. Tap <b>×</b> next to an expense or payment to delete it.
          Balances and “Who pays whom” are recalculated straight away. To change an expense, delete it and add it again.
        </p>
        <p>Tapping <b>Mark paid</b> by mistake works the same way: delete that payment from History.</p>
      </HelpSection>

      <HelpSection title="Paise and rounding">
        <p>
          When an amount doesn’t divide evenly, shares differ by at most 1 paisa. For example, Rs 10 between three
          people is Rs 3.34 + Rs 3.33 + Rs 3.33. Nothing is ever lost or added. That’s why such shares are shown as a
          range, like “Rs 3.33–Rs 3.34”.
        </p>
      </HelpSection>

      <HelpSection title="Where your data is kept">
        <p>
          Groups are saved <b>only in this browser on this device</b>. Other people won’t see them on their phones, and
          clearing your browser data or using a private window will remove them. One person keeping the group and
          telling the others what they owe works best.
        </p>
      </HelpSection>
    </div>
  );
}
