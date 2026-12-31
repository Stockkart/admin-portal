/** How a ledger part reads on screen; the other parts show as the API names them. */
export const partLabel = (part: string) => (part === 'VOUCHER_CUT' ? 'Voucher commission' : part);
