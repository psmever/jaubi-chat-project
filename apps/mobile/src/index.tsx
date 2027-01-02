import { registerRootComponent } from 'expo';
import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { SplashScreen } from './screens/SplashScreen';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '');
const minimumSplashDurationMs = __DEV__ ? 1000 : 0;

type StartupStatus = 'checking' | 'ready' | 'unavailable';

function App() {
    const [status, setStatus] = useState<StartupStatus>('checking');

    useEffect(() => {
        if (status !== 'checking') {
            return;
        }

        const startedAt = Date.now();
        const controller = new AbortController();
        let transitionTimeout: ReturnType<typeof setTimeout> | undefined;
        const timeout = setTimeout(() => {
            controller.abort();
            setStatus('unavailable');
        }, 5000);

        function finishCheck(nextStatus: 'ready' | 'unavailable') {
            if (controller.signal.aborted) {
                return;
            }

            clearTimeout(timeout);
            const remainingTime = minimumSplashDurationMs - (Date.now() - startedAt);
            if (remainingTime > 0) {
                transitionTimeout = setTimeout(() => setStatus(nextStatus), remainingTime);
                return;
            }

            setStatus(nextStatus);
        }

        async function checkBackend() {
            if (!apiBaseUrl) {
                finishCheck('unavailable');
                return;
            }

            try {
                const response = await fetch(`${apiBaseUrl}/health`, {
                    signal: controller.signal,
                });
                const body = response.ok ? await response.json() : null;

                finishCheck(body?.data?.status === 'healthy' ? 'ready' : 'unavailable');
            } catch {
                finishCheck('unavailable');
            }
        }

        void checkBackend();

        return () => {
            clearTimeout(timeout);
            clearTimeout(transitionTimeout);
            controller.abort();
        };
    }, [status]);

    if (status === 'checking') {
        return <SplashScreen />;
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Jaubi Chat</Text>
            {status === 'unavailable' && (
                <>
                    <Text style={styles.description}>서비스에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.</Text>
                    <Button title="다시 시도" onPress={() => setStatus('checking')} />
                </>
            )}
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
        textAlign: 'center',
    },
});

registerRootComponent(App);
