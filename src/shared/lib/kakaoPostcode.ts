const SCRIPT_SRC = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

export type PostcodeResult = {
  zonecode: string;
  address: string;
  roadAddress: string;
  buildingName: string;
};

type PostcodeOptions = {
  oncomplete: (data: PostcodeResult) => void;
  width?: string;
  height?: string;
};

type PostcodeInstance = { embed: (element: HTMLElement) => void };
type PostcodeConstructor = new (options: PostcodeOptions) => PostcodeInstance;

declare global {
  interface Window {
    daum?: { Postcode?: PostcodeConstructor };
  }
}

let loading: Promise<PostcodeConstructor> | null = null;

/** Loads the browser address widget once and resolves its constructor when available. */
export const loadKakaoPostcode = (): Promise<PostcodeConstructor> => {
  const ready = window.daum?.Postcode;
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<PostcodeConstructor>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      const Postcode = window.daum?.Postcode;
      if (Postcode) resolve(Postcode);
      else reject(new Error('Postcode not available'));
    };
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error('Failed to load postcode script'));
    };
    document.head.appendChild(script);
  });
  return loading;
};
