import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function SplashScreen() {
    return (
        <View style={styles.container}>
            <View style={styles.brand}>
                <View style={styles.mark}>
                    <View style={styles.bubbleTail} />
                    <View style={styles.bubble}>
                        <View style={styles.dot} />
                        <View style={styles.dot} />
                        <View style={styles.dot} />
                    </View>
                </View>
                <Text style={styles.title}>Jaubi Chat</Text>
            </View>
            <View style={styles.connectionStatus} accessibilityRole="progressbar" accessibilityLabel="서비스에 연결하고 있어요.">
                <ActivityIndicator color={mint} />
                <Text style={styles.description}>서비스에 연결하고 있어요.</Text>
            </View>
        </View>
    );
}

const navy = '#101B30';
const mint = '#82F0C9';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: navy,
        paddingHorizontal: 24,
        paddingBottom: 48,
    },
    brand: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 24,
    },
    mark: {
        paddingBottom: 8,
    },
    bubble: {
        width: 92,
        height: 66,
        borderRadius: 25,
        backgroundColor: mint,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    bubbleTail: {
        position: 'absolute',
        left: 18,
        bottom: 2,
        width: 18,
        height: 18,
        borderRadius: 4,
        backgroundColor: mint,
        transform: [{ rotate: '45deg' }],
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: navy,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 36,
        fontWeight: '700',
        textAlign: 'center',
    },
    connectionStatus: {
        alignItems: 'center',
        gap: 10,
    },
    description: {
        color: '#B9C9DA',
        fontSize: 14,
        textAlign: 'center',
    },
});
