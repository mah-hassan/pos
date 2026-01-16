import { useEffect, useRef, useState } from 'react'

interface BarcodeScannerOptions {
  /**
   * Minimum time between characters (in ms) to be considered a scanner input
   * Scanners typically input faster than humans can type
   * @default 50
   */
  minCharInterval?: number

  /**
   * Maximum time to wait for next character before resetting (in ms)
   * @default 100
   */
  maxCharInterval?: number

  /**
   * Key that indicates end of scan (usually Enter)
   * @default 'Enter'
   */
  endKey?: string

  /**
   * Minimum length of barcode to be valid
   * @default 3
   */
  minLength?: number

  /**
   * Callback when a barcode is scanned
   */
  onScan?: (barcode: string) => void

  /**
   * Callback when scan fails validation
   */
  onError?: (error: string) => void

  /**
   * Enable or disable the scanner
   * @default true
   */
  enabled?: boolean
}

interface BarcodeScannerResult {
  /**
   * The last scanned barcode
   */
  barcode: string | null

  /**
   * Whether a scan is currently in progress
   */
  isScanning: boolean

  /**
   * Manually reset the scanned barcode
   */
  resetBarcode: () => void
}

/**
 * Custom hook for scanning barcodes/QR codes with USB scanner devices
 *
 * USB scanners typically act as keyboard input devices, sending rapid keypresses
 * followed by an Enter key. This hook detects this pattern.
 *
 * @example
 * ```tsx
 * const { barcode, isScanning } = useBarcodeScanner({
 *   onScan: (code) => {
 *     console.log('Scanned:', code)
 *     // Search product by barcode
 *     searchProduct(code)
 *   },
 *   minLength: 8
 * })
 * ```
 */
export function useBarcodeScanner(options: BarcodeScannerOptions = {}): BarcodeScannerResult {
  const {
    maxCharInterval = 100,
    endKey = 'Enter',
    minLength = 3,
    onScan,
    onError,
    enabled = true
  } = options

  const [barcode, setBarcode] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)

  const bufferRef = useRef<string>('')
  const lastKeyTimeRef = useRef<number>(0)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const resetBarcode = (): void => {
    setBarcode(null)
  }

  const resetBuffer = (): void => {
    bufferRef.current = ''
    setIsScanning(false)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  useEffect(() => {
    if (!enabled) {
      resetBuffer()
      return
    }

    const handleKeyPress = (event: KeyboardEvent): void => {
      const currentTime = Date.now()
      const timeDiff = currentTime - lastKeyTimeRef.current

      // Ignore if input is coming from a text input field
      const target = event.target as HTMLElement

      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return
      }

      // Check if this is the end key (Enter)
      if (event.key === endKey) {
        event.preventDefault()

        const scannedCode = bufferRef.current.trim()

        if (scannedCode.length >= minLength) {
          setBarcode(scannedCode)
          setIsScanning(false)

          if (onScan) {
            onScan(scannedCode)
          }
        } else if (scannedCode.length > 0) {
          if (onError) {
            onError(`Barcode too short: ${scannedCode.length} characters (minimum: ${minLength})`)
          }
        }

        resetBuffer()
        return
      }

      // Ignore special keys
      if (event.key.length > 1 && event.key !== endKey) {
        return
      }

      // Check if input is fast enough to be from a scanner
      if (timeDiff > maxCharInterval && bufferRef.current.length > 0) {
        resetBuffer()
      }

      // Add character to buffer
      if (event.key.length === 1) {
        event.preventDefault()
        bufferRef.current += event.key
        setIsScanning(true)
        lastKeyTimeRef.current = currentTime

        // Set timeout to reset buffer if no more input comes
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
        timeoutRef.current = setTimeout(() => {
          resetBuffer()
        }, maxCharInterval * 2)
      }
    }

    window.addEventListener('keydown', handleKeyPress)

    return () => {
      window.removeEventListener('keydown', handleKeyPress)
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [enabled, endKey, minLength, maxCharInterval, onScan, onError])

  return {
    barcode,
    isScanning,
    resetBarcode
  }
}
