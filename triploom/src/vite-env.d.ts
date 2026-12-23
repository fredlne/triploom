/// <reference types="vite/client" />
/// <reference types="vite/client" />
declare module 'opencc-js' {
  export function Converter(options: {
    from: string;
    to: string;
  }): (text: string) => string;
}
declare module 'city-timezones' {
  interface City {
    city: string;
    iso2: string;
    timezone: string;
    lat: number;
    lng: number;
    province?: string;
  }
  export function lookupViaCity(city: string): City[];
  const api: {
    lookupViaCity: typeof lookupViaCity;
  };
  export default api;
}
