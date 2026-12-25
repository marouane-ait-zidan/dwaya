// Browser preview: the code lives only until the page is reloaded.
let pin: string | null = null;
export const hasPin = async () => pin !== null;
export const setPin = async (p: string) => { pin = p; };
export const checkPin = async (p: string) => pin === null || pin === p;
export const removePin = async () => { pin = null; };
export const phoneOwnerConfirmed = async (_prompt: string) => true;
