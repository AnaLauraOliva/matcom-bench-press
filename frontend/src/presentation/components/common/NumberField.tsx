
type NumberFieldProps = {
  /** Valor actual como texto, igual que el resto del formulario. */
  value: string
  /** Recibe el nuevo valor ya normalizado. */
  onChange: (value: string) => void
  /** Atributo `name` del input nativo; por defecto `number`. */
  name?: string
}

/**
 * Campo numérico con botones de incremento y decremento.
 *
 * Mantiene el rango 1–120 tanto en los botones como en el input nativo. Se usa
 * para la edad en el registro, aunque el límite es genérico.
 */
function NumberField({ value, onChange, name = 'number' }: NumberFieldProps) {
  // Un campo vacío se trata como 0 para no romper la aritmética.
  const parsed = Number(value)

  // Incrementa el valor sin superar el máximo permitido.
  function increaseValue() {
    onChange(String(Math.min(120, (parsed || 0) + 1)))
  }

  // Disminuye el valor sin bajar de 1; si el campo está vacío, el primer
  // decremento fija directamente el mínimo.
  function decreaseValue() {
    onChange(String(Math.max(1, (parsed || 2) - 1)))
  }

  return (
    <div className="number-control">
      <input
        className="number-input"
        type="number"
        name={name}
        min={1}
        max={120}
        step={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      />

      <div className="number-buttons">
        <button
          type="button"
          aria-label="Incrementar valor"
          title="Incrementar valor"
          disabled={parsed >= 120}
          onClick={increaseValue}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="m6 14 6-6 6 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Decrementar valor"
          title="Decrementar valor"
          disabled={value !== '' && parsed <= 1}
          onClick={decreaseValue}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="m6 10 6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default NumberField
