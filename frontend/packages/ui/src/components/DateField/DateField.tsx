import { TextField, type TextFieldProps } from '../TextField/TextField';

/** Só dígitos, com as barras postas à medida que se digita. */
export function mascararData(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

/** `dd/mm/aaaa` de um dia que existe (anos de 1900 a 2999, como a API) vira `aaaa-mm-dd`. */
export function lerData(texto: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/((?:19|2\d)\d{2})$/.exec(texto);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

export type DateFieldProps = Omit<
  TextFieldProps,
  'onChange' | 'onChangeText' | 'keyboardType' | 'inputMode'
> & {
  onChange: (texto: string) => void;
};

/** Campo de data (DS 10.6) digitado como dd/mm/aaaa, com teclado numérico. */
export function DateField({ onChange, ajuda = 'dd/mm/aaaa', ...resto }: DateFieldProps) {
  return (
    <TextField
      {...resto}
      ajuda={ajuda}
      inputMode="numeric"
      onChangeText={(t) => onChange(mascararData(t))}
    />
  );
}
