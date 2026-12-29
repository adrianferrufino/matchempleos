/** Los avisos al teléfono. En la web no hay: esta versión no hace nada, y la verdadera está en `push.native.ts`. */

type Push = { granted: boolean; canAskAgain: boolean; turnOn: () => Promise<void> };

export const usePush = (): Push | null => null;
export const useOpenedNotice = (_isReady: boolean) => {};
export const findPhone = async (): Promise<string | undefined> => undefined;
export const forgetPhone = async () => {};
