const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

/**
 * 픽시캠(Pixy Camera) 연결 및 제어 클래스
 * Pixy2를 시리얼 통신으로 제어합니다.
 */
class PixyCam {
  constructor(portName = 'COM8', baudRate = 115200) {
    this.portName = portName;
    this.baudRate = baudRate;
    this.port = null;
    this.parser = null;
    this.isConnected = false;
    this.dataCallback = null;
  }

  /**
   * 픽시캠에 연결
   */
  async connect() {
    return new Promise((resolve, reject) => {
      try {
        this.port = new SerialPort({
          path: this.portName,
          baudRate: this.baudRate,
          dataBits: 8,
          parity: 'none',
          stopBits: 1
        });

        // 데이터 파싱을 위한 parser 설정
        this.parser = this.port.pipe(new ReadlineParser({ delimiter: '\n' }));

        this.port.on('open', () => {
          console.log(`✅ 픽시캠이 ${this.portName} 포트에 연결되었습니다.`);
          this.isConnected = true;
          resolve(true);
        });

        this.port.on('error', (err) => {
          console.error('❌ 연결 오류:', err.message);
          this.isConnected = false;
          reject(err);
        });

        this.port.on('close', () => {
          console.log('📴 픽시캠 연결이 종료되었습니다.');
          this.isConnected = false;
        });

        // 데이터 수신 이벤트
        this.parser.on('data', (data) => {
          console.log('📸 수신된 데이터:', data.trim());
          if (this.dataCallback) {
            this.dataCallback(data.trim());
          }
        });

        // Raw 바이너리 데이터 수신 (Pixy2의 경우)
        this.port.on('data', (buffer) => {
          // 바이너리 데이터 처리
          this.handleBinaryData(buffer);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 바이너리 데이터 처리 (Pixy2 객체 감지 데이터)
   */
  handleBinaryData(buffer) {
    // Pixy2는 특정 프로토콜로 데이터를 전송
    // 자세한 파싱은 Pixy2 프로토콜 문서 참조
    const hex = buffer.toString('hex');
    if (hex.length > 0) {
      // console.log('Raw 데이터:', hex);
    }
  }

  /**
   * 데이터 수신 콜백 설정
   */
  onData(callback) {
    this.dataCallback = callback;
  }

  /**
   * 명령어 전송
   */
  sendCommand(command) {
    if (!this.isConnected) {
      console.error('❌ 픽시캠이 연결되지 않았습니다.');
      return false;
    }

    return new Promise((resolve, reject) => {
      this.port.write(command + '\n', (err) => {
        if (err) {
          console.error('❌ 명령어 전송 실패:', err.message);
          reject(err);
        } else {
          console.log('📤 명령어 전송:', command);
          resolve(true);
        }
      });
    });
  }

  /**
   * 바이트 배열 전송 (Pixy2 프로토콜용)
   */
  sendBytes(bytes) {
    if (!this.isConnected) {
      console.error('❌ 픽시캠이 연결되지 않았습니다.');
      return false;
    }

    return new Promise((resolve, reject) => {
      const buffer = Buffer.from(bytes);
      this.port.write(buffer, (err) => {
        if (err) {
          console.error('❌ 데이터 전송 실패:', err.message);
          reject(err);
        } else {
          console.log('📤 바이트 전송:', bytes);
          resolve(true);
        }
      });
    });
  }

  /**
   * 버전 정보 요청 (Pixy2)
   */
  async getVersion() {
    // Pixy2 프로토콜: 버전 요청
    const versionRequest = [0xae, 0xc1, 0x0e, 0x00];
    await this.sendBytes(versionRequest);
  }

  /**
   * LED 밝기 설정 (Pixy2)
   * @param {number} r - Red (0-255)
   * @param {number} g - Green (0-255)
   * @param {number} b - Blue (0-255)
   */
  async setLED(r, g, b) {
    // Pixy2 LED 설정 명령
    const ledCommand = [0xae, 0xc1, 0x14, 0x00, r, g, b];
    await this.sendBytes(ledCommand);
  }

  /**
   * 연결 해제
   */
  async disconnect() {
    if (this.port && this.port.isOpen) {
      return new Promise((resolve) => {
        this.port.close(() => {
          console.log('🔌 픽시캠 연결 해제');
          this.isConnected = false;
          resolve(true);
        });
      });
    }
  }
}

// 픽시캠 테스트 및 사용 예제
async function main() {
  const pixy = new PixyCam('COM8'); // 포트 번호를 확인한 포트로 변경

  try {
    // 연결
    await pixy.connect();

    // 데이터 수신 콜백 설정
    pixy.onData((data) => {
      console.log('🎯 감지된 객체:', data);
    });

    // 2초 대기
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 버전 정보 요청 (Pixy2인 경우)
    console.log('\n📋 버전 정보 요청...');
    await pixy.getVersion();

    // 3초 대기
    await new Promise(resolve => setTimeout(resolve, 3000));

    // LED 색상 변경 (빨강)
    console.log('\n💡 LED를 빨강으로 설정...');
    await pixy.setLED(255, 0, 0);

    // 3초 대기
    await new Promise(resolve => setTimeout(resolve, 3000));

    // LED 색상 변경 (파랑)
    console.log('\n💡 LED를 파랑으로 설정...');
    await pixy.setLED(0, 0, 255);

    // 5초 후 종료
    setTimeout(async () => {
      await pixy.disconnect();
      process.exit(0);
    }, 5000);

  } catch (error) {
    console.error('❌ 오류 발생:', error);
    process.exit(1);
  }
}

// 모듈로 사용할 경우
if (require.main === module) {
  // 직접 실행된 경우
  main();
} else {
  // 다른 파일에서 require로 불러온 경우
  module.exports = PixyCam;
}
