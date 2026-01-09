const os = require('os');

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  const addresses = [];

  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Пропускаем внутренние и не-IPv4 адреса
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push({
          name: name,
          address: iface.address
        });
      }
    }
  }

  return addresses;
}

const ips = getLocalIP();

console.log('\n🌐 IP адреса вашего компьютера:\n');
if (ips.length === 0) {
  console.log('❌ Не найдено доступных IP адресов');
  console.log('Убедитесь, что вы подключены к сети Wi-Fi или Ethernet\n');
} else {
  ips.forEach(({ name, address }) => {
    console.log(`  ${name}: ${address}`);
  });
  console.log('\n📱 Для доступа с телефона используйте:');
  console.log(`   Frontend: http://${ips[0].address}:3000`);
  console.log(`   Backend:  http://${ips[0].address}:3001\n`);
  console.log('💡 Убедитесь, что телефон подключен к той же Wi-Fi сети\n');
}

