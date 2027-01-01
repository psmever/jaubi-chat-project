import { registerRootComponent } from 'expo';
import { useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '');

function App() {
    const [status, setStatus] = useState('버튼을 눌러 연결을 확인하세요.');
    const [isChecking, setIsChecking] = useState(false);

    async function checkBackend() {
        if (!apiBaseUrl) {
            setStatus('개발용 API 주소가 설정되지 않았습니다.');
            return;
        }

        setIsChecking(true);
        setStatus('백엔드에 연결하는 중입니다.');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        try {
            const response = await fetch(`${apiBaseUrl}/health`, {
                signal: controller.signal,
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const body = await response.json();

            if (body?.data?.status !== 'healthy') {
                throw new Error('예상한 상태 응답을 받지 못했습니다.');
            }

            setStatus('백엔드 연결 성공 (healthy)');
        } catch (error) {
            const message = error instanceof Error ? error.message : '알 수 없는 오류';
            setStatus(`백엔드 연결 실패 (${message})`);
        } finally {
            clearTimeout(timeout);
            setIsChecking(false);
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Jaubi Chat</Text>
            <Button title="백엔드 연결 확인" onPress={checkBackend} disabled={isChecking} />
            <Text style={styles.description}>{status}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: 24,
    },
    title: {
        color: '#111827',
        fontSize: 28,
        fontWeight: '700',
    },
    description: {
        color: '#374151',
    },
});

registerRootComponent(App);
