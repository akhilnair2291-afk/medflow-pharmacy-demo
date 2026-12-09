import fs from 'fs';
const p = 'src/app/page.tsx';
let s = fs.readFileSync(p, 'utf8');

const posStart = s.indexOf('          {active === "pos" && (');
const invMarker = '          {/* Inventory */}';
const invIdx = s.indexOf(invMarker);
if (posStart < 0 || invIdx < 0) {
  console.error('missing markers', posStart, invIdx);
  process.exit(1);
}

const newPos = `          {active === "pos" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-sm text-[var(--text-secondary)]">
                  <span className="text-[var(--text-primary)] font-medium">Peak-Hour POS</span> • Barcode-first • FEFO
                </div>
                <LiquidButton variant="glass" onClick={() => setActive("inventory")} className="px-3 py-2">
                  Go to Inventory
                </LiquidButton>
              </div>

              {showSubstituteBanner && (
                <div className="rounded-lg border border-amber-300/40 bg-amber-500/10 p-3 flex items-start gap-3">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-[var(--text-primary)]">Out of Stock Alert + Substitute Suggestion</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                      {augmentin && augmentin.stock === 0
                        ? "Augmentin 625 Duo is out of stock. Suggest salt-matched alternatives (same salt: Amoxycillin + Clavulanic Acid)."
                        : "Check salt-matched substitutes if your searched item is unavailable."}
                    </div>
                    {substitutes.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {substitutes.map((s2) => (
                          <button
                            key={s2.id}
                            onClick={() => addToCart(s2)}
                            className="px-2 py-1 rounded-md border border-[var(--border-hairline)] bg-white/5 hover:bg-white/10 text-sm text-[var(--text-primary)]"
                          >
                            Add {s2.brand} ({s2.stock} left)
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <Card
                    title="Medicine Search (Barcode / Name / Salt)"
                    right={
                      <div className="hidden sm:flex items-center gap-2 text-[11px] text-[var(--text-secondary)] font-mono">
                        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-white/5">Barcode-first POS</span>
                        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-white/5">FEFO</span>
                      </div>
                    }
                  >
                    <div className="relative">
                      <Search className="h-4 w-4 text-[var(--text-secondary)] absolute left-3 top-3" />
                      <input
                        id="pos-search"
                        value={posQuery}
                        onChange={(e) => setPosQuery(e.target.value)}
                        placeholder="Search brand / salt / scan barcode…"
                        className="w-full h-11 pl-9 pr-3 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {posResults.map((it) => {
                        const inCart = cartQtyByItemId.get(it.id) ?? 0;
                        const available = it.stock - inCart;
                        const d = daysUntil(it.expiry);
                        const fefoSoon = d <= 30;
                        return (
                          <div key={it.id} className={cn("rounded-md border p-3 bg-[var(--bg-canvas)]", available <= 0 ? "opacity-60 border-[var(--border-hairline)]" : "border-[var(--border-hairline)]")}> 
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-[var(--text-primary)] truncate">{it.brand}</div>
                                <div className="text-[11px] text-[var(--text-secondary)] truncate">{it.salt}</div>
                                <div className="mt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">Batch {it.batch} • Rack {it.rack} • Exp {it.expiry}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">{fmtINR(it.mrp)}</div>
                                <div className={cn("text-[11px] tabular-nums", available <= 0 ? "text-rose-600 dark:text-rose-300" : "text-[var(--text-secondary)]")}>{available <= 0 ? "Out of Stock" : \`Available: \${available}\`}</div>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2">
                              {fefoSoon ? (
                                <span className="px-2 py-0.5 rounded-full border border-amber-300/40 text-amber-600 dark:text-amber-300 text-[11px]">FEFO • {d}d</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-secondary)] text-[11px]">In Stock</span>
                              )}
                              <LiquidButton variant="primary" className="px-3 py-2 text-sm min-h-[44px]" onClick={() => addToCart(it)} disabled={available <= 0}>
                                {available <= 0 ? "Unavailable" : "Add to Bill"}
                              </LiquidButton>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </div>

                <div className="hidden lg:block">
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">Current Bill</div>
                      <LiquidButton variant="danger" onClick={resetCart} disabled={posCart.length === 0} className="px-2 py-1 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" /> Reset Cart
                      </LiquidButton>
                    </div>
                    <div className="mt-3 space-y-2">
                      {posCart.length === 0 && <div className="text-sm text-[var(--text-secondary)]">No items added yet.</div>}
                      {posCart.map((l) => {
                        const inv = app.inventory.find((i) => i.id === l.itemId);
                        const canInc = inv ? (cartQtyByItemId.get(l.itemId) ?? 0) < inv.stock : false;
                        return (
                          <div key={l.itemId} className="flex items-center justify-between border border-[var(--border-hairline)] rounded-md px-3 py-2 gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-sm text-[var(--text-primary)] truncate">{l.brand}</div>
                              <div className="text-[11px] text-[var(--text-secondary)]">{l.batch} • {fmtINR(l.mrp)}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => decCartItem(l.itemId)} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md min-w-[36px] min-h-[36px]">-</button>
                              <span className="tabular-nums text-sm w-6 text-center">{l.qty}</span>
                              <button onClick={() => incCartItem(l.itemId)} disabled={!canInc} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md disabled:opacity-40 min-w-[36px] min-h-[36px]">+</button>
                              <button onClick={() => removeCartItem(l.itemId)} className="px-2 py-1 text-rose-600 dark:text-rose-300 min-w-[36px] min-h-[36px]">✕</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 border-t border-[var(--border-hairline)] pt-3 space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Subtotal</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartSubtotal)}</span></div>
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">GST (split CGST+SGST)</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(gstTotal)}</span></div>
                      <div className="flex justify-between font-semibold"><span className="text-[var(--text-primary)]">Total</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartTotal)}</span></div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                      <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                      <label className="text-[11px] text-[var(--text-secondary)]">Customer WhatsApp Number</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] text-sm">+91</span>
                        <input value={posCustomerPhone} onChange={(e) => setPosCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-r-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="9xxxxxxxxx" />
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="text-[11px] text-[var(--text-secondary)] mb-2">Payment Mode</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(["UPI", "Cash", "Credit"] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setPaymentMode(m)}
                            className={cn(
                              "px-2 py-2 rounded-md border text-sm min-h-[44px]",
                              paymentMode === m ? "border-emerald-300/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-[var(--border-hairline)] text-[var(--text-secondary)]"
                            )}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <LiquidButton variant="primary" onClick={completeBill} disabled={posCart.length === 0} className="mt-4 w-full min-h-[44px]">
                      <CheckCircle2 className="h-4 w-4" /> Complete Bill & Send on WhatsApp
                    </LiquidButton>
                  </div>
                </div>
              </div>

              {posCart.length > 0 && (
                <div className="lg:hidden fixed bottom-16 inset-x-3 z-40 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl shadow-xl p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm text-[var(--text-primary)]">
                      <span className="font-semibold">{posCart.reduce((s,l)=>s+l.qty,0)} Items</span>
                      <span className="text-[var(--text-secondary)]"> • </span>
                      <span className="font-semibold">{fmtINR(cartTotal)}</span>
                    </div>
                    <LiquidButton variant="primary" onClick={() => setShowMobileBill(true)} className="px-3 py-2 text-sm min-h-[44px]">
                      View Bill
                    </LiquidButton>
                  </div>
                </div>
              )}

              {showMobileBill && (
                <div className="lg:hidden fixed inset-0 z-[70]">
                  <button className="absolute inset-0 bg-black/40" onClick={() => setShowMobileBill(false)} aria-label="Close bill" />
                  <div className="absolute bottom-0 inset-x-0 rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] backdrop-blur-xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[88vh] overflow-y-auto">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">Current Bill</div>
                      <div className="flex items-center gap-2">
                        <LiquidButton variant="danger" onClick={() => { resetCart(); }} disabled={posCart.length === 0} className="px-2 py-1 text-xs">
                          Reset Cart
                        </LiquidButton>
                        <button onClick={() => setShowMobileBill(false)} className="p-2 rounded-md hover:bg-white/10"><X className="h-4 w-4 text-[var(--text-secondary)]" /></button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {posCart.length === 0 && <div className="text-sm text-[var(--text-secondary)]">No items added yet.</div>}
                      {posCart.map((l) => {
                        const inv = app.inventory.find((i) => i.id === l.itemId);
                        const canInc = inv ? (cartQtyByItemId.get(l.itemId) ?? 0) < inv.stock : false;
                        return (
                          <div key={l.itemId} className="flex items-center justify-between border border-[var(--border-hairline)] rounded-md px-3 py-2 gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-sm text-[var(--text-primary)] truncate">{l.brand}</div>
                              <div className="text-[11px] text-[var(--text-secondary)]">{l.batch} • {fmtINR(l.mrp)}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => decCartItem(l.itemId)} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md min-w-[40px] min-h-[40px]">-</button>
                              <span className="tabular-nums text-sm w-6 text-center">{l.qty}</span>
                              <button onClick={() => incCartItem(l.itemId)} disabled={!canInc} className="px-2 py-1 border border-[var(--border-hairline)] rounded-md disabled:opacity-40 min-w-[40px] min-h-[40px]">+</button>
                              <button onClick={() => removeCartItem(l.itemId)} className="px-2 py-1 text-rose-600 dark:text-rose-300 min-w-[40px] min-h-[40px]">✕</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 border-t border-[var(--border-hairline)] pt-3 space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Subtotal</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartSubtotal)}</span></div>
                      <div className="flex justify-between"><span className="text-[var(--text-secondary)]">GST</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(gstTotal)}</span></div>
                      <div className="flex justify-between font-semibold"><span className="text-[var(--text-primary)]">Total</span><span className="tabular-nums text-[var(--text-primary)]">{fmtINR(cartTotal)}</span></div>
                    </div>
                    <div className="mt-4 space-y-2">
                      <label className="text-[11px] text-[var(--text-secondary)]">Customer (optional)</label>
                      <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="Walk-in / Name" />
                      <label className="text-[11px] text-[var(--text-secondary)]">+91 WhatsApp</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-white/5 text-[var(--text-secondary)] text-sm">+91</span>
                        <input value={posCustomerPhone} onChange={(e) => setPosCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-r-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)]" placeholder="9xxxxxxxxx" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="text-[11px] text-[var(--text-secondary)] mb-2">Payment Mode</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(["UPI", "Cash", "Credit"] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => setPaymentMode(m)}
                            className={cn(
                              "px-2 py-2 rounded-md border text-sm min-h-[44px]",
                              paymentMode === m ? "border-emerald-300/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-[var(--border-hairline)] text-[var(--text-secondary)]"
                            )}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <LiquidButton variant="primary" onClick={() => { completeBill(); setShowMobileBill(false); }} disabled={posCart.length === 0} className="mt-4 w-full min-h-[44px]">
                      <CheckCircle2 className="h-4 w-4" /> Complete Bill & Send on WhatsApp
                    </LiquidButton>
                  </div>
                </div>
              )}
            </div>
          )}\n`;

s = s.slice(0, posStart) + newPos + s.slice(invIdx);
fs.writeFileSync(p, s);
console.log('done');
