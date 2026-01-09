export function MapLegend() {
  return (
    <div style={{
      position: 'absolute',
      top: 10,
      right: 10,
      background: 'white',
      padding: '10px',
      borderRadius: '4px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
      zIndex: 1000,
      fontSize: '12px'
    }}>
      <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>Свободные места:</div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
        <div style={{ width: '12px', height: '12px', background: '#28a745', borderRadius: '50%', marginRight: '6px' }}></div>
        <span>Есть места</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
        <div style={{ width: '12px', height: '12px', background: '#ffc107', borderRadius: '50%', marginRight: '6px' }}></div>
        <span>Мало мест</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ width: '12px', height: '12px', background: '#dc3545', borderRadius: '50%', marginRight: '6px' }}></div>
        <span>Мест нет</span>
      </div>
    </div>
  );
}



















