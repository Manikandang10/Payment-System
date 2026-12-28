import React from 'react'
import {
  AlertCircle, Camera, CameraOff, CheckCircle2, RefreshCw, X,
} from 'lucide-react'

function getCameraError(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return 'Camera access was denied. Allow camera permission in your browser settings, then try again.'
  }
  if (error?.name === 'NotFoundException' || error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return 'No camera was found on this device.'
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return 'The camera is already in use by another application.'
  }
  if (error?.name === 'NotSupportedError' || error?.name === 'SecurityError') {
    return 'Camera scanning requires a secure HTTPS connection or localhost.'
  }
  return error?.message || 'Unable to start the camera. Check camera permissions and try again.'
}

function formatAmount(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

export function QrScannerPage({ onResolveQr, onClose }) {
  const videoRef = React.useRef(null)
  const controlsRef = React.useRef(null)
  const scanRunRef = React.useRef(0)
  const inFlightRef = React.useRef(false)
  const startingRef = React.useRef(false)
  const processedPayloadsRef = React.useRef(new Set())
  const [cameraState, setCameraState] = React.useState('idle')
  const [cameraError, setCameraError] = React.useState('')
  const [scanError, setScanError] = React.useState('')
  const [result, setResult] = React.useState(null)

  const stopCamera = React.useCallback(() => {
    scanRunRef.current += 1
    startingRef.current = false
    controlsRef.current?.stop()
    controlsRef.current = null
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop())
      videoRef.current.srcObject = null
    }
    setCameraState('idle')
  }, [])

  const resolvePayload = React.useCallback(async (payload, controls, scanRun) => {
    controls?.stop()
    controlsRef.current = null
    setCameraState('idle')
    if (processedPayloadsRef.current.has(payload)) {
      setScanError('This QR code was already scanned in this session. Scan another code or retry.')
      return
    }
    processedPayloadsRef.current.add(payload)
    if (inFlightRef.current) return
    inFlightRef.current = true
    setScanError('')
    setResult(null)
    try {
      const requestDetails = await onResolveQr(payload)
      if (scanRun === scanRunRef.current) setResult(requestDetails)
    } catch (error) {
      if (scanRun === scanRunRef.current) setScanError(error.message || 'This QR code could not be validated.')
    } finally {
      inFlightRef.current = false
    }
  }, [onResolveQr])

  const startCamera = React.useCallback(async () => {
    if (startingRef.current || controlsRef.current) return
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera scanning requires a secure HTTPS connection or localhost.')
      return
    }
    startingRef.current = true
    setCameraError('')
    setScanError('')
    setResult(null)
    setCameraState('starting')
    const scanRun = ++scanRunRef.current
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      if (scanRun !== scanRunRef.current) return
      const reader = new BrowserQRCodeReader()
      const controls = await reader.decodeFromConstraints(
        { audio: false, video: { facingMode: { ideal: 'environment' } } },
        videoRef.current,
        (decoded, _error, scannerControls) => {
          if (!decoded || inFlightRef.current || scanRun !== scanRunRef.current) return
          void resolvePayload(decoded.getText(), scannerControls, scanRun)
        },
      )
      if (scanRun !== scanRunRef.current) {
        controls.stop()
        return
      }
      controlsRef.current = controls
      startingRef.current = false
      setCameraState('scanning')
    } catch (error) {
      if (scanRun !== scanRunRef.current) return
      startingRef.current = false
      setCameraState('idle')
      setCameraError(getCameraError(error))
    }
  }, [resolvePayload])

  React.useEffect(() => {
    void startCamera()
    return stopCamera
  }, [startCamera, stopCamera])

  const restartCamera = async () => {
    stopCamera()
    processedPayloadsRef.current.clear()
    setCameraError('')
    setScanError('')
    setResult(null)
    await startCamera()
  }

  const closeScanner = () => {
    stopCamera()
    onClose()
  }

  const canRetry = cameraState === 'idle' && (cameraError || scanError || result)

  return (
    <main className="qr-scanner-screen">
      <header className="qr-scanner-heading">
        <div><span className="premium-eyebrow">SECURE FINANCE OPERATIONS</span><h1>QR code scanner</h1><p>Scan a PayFlow QR code to securely view its request details.</p></div>
        <button type="button" className="qr-close-button" onClick={closeScanner} aria-label="Close QR scanner" title="Close scanner"><X size={19} /></button>
      </header>
      <section className="premium-card qr-scanner-card">
        <div className={`qr-camera-view ${cameraState === 'scanning' ? 'is-scanning' : ''}`}>
          <video ref={videoRef} muted playsInline autoPlay aria-label="QR code camera preview" />
          {cameraState !== 'scanning' && <div className="qr-camera-placeholder"><span><CameraOff size={23} /></span><strong>{cameraState === 'starting' ? 'Opening camera…' : 'Camera unavailable'}</strong><small>{cameraState === 'starting' ? 'Allow camera access when your browser asks.' : 'Allow camera access or check that a camera is connected.'}</small></div>}
          {cameraState === 'scanning' && <><div className="qr-scan-frame" aria-hidden="true"><i /></div><div className="qr-scan-instruction">Position the QR code inside the frame</div></>}
          {cameraState === 'scanning' && <div className="qr-camera-status"><span />Scanning</div>}
        </div>
        {cameraError && <p className="qr-message qr-message-error" role="alert"><AlertCircle size={15} />{cameraError}</p>}
        {scanError && <p className="qr-message qr-message-error" role="alert"><AlertCircle size={15} />{scanError}</p>}
        {canRetry && <button type="button" className="premium-button button-outline qr-retry-button" onClick={restartCamera}><RefreshCw size={14} />{result ? 'Scan another code' : 'Try again'}</button>}
        {result && <article className="qr-result-card" aria-live="polite">
          <div className="qr-result-heading"><span className="qr-result-symbol"><CheckCircle2 size={17} /></span><div><strong>Request details loaded</strong><small>Validated by the PayFlow server</small></div></div>
          <div className="qr-result-details">
            <div><small>REQUEST REFERENCE</small><strong>{result.reference}</strong></div>
            <div><small>EMPLOYEE</small><strong>{result.employeeName}</strong></div>
            <div><small>BUSINESS PURPOSE</small><strong>{result.purpose}</strong></div>
            <div><small>AMOUNT</small><strong>{formatAmount(result.amount)}</strong></div>
            <div><small>STATUS</small><strong>{String(result.status).replaceAll('_', ' ')}</strong></div>
            <div><small>APPROVAL LEVEL</small><strong>{String(result.approvalLevel).replaceAll('_', ' ')}</strong></div>
          </div>
        </article>}
      </section>
    </main>
  )
}
