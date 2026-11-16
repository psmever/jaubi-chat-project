import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../../../shared/api/api-client';
import { verifyEmail } from '../api/verify-email';

type ErrorContent = {
    eyebrow: string;
    title: string;
    description: string;
};

const errorContentByCode: Record<string, ErrorContent> = {
    AUTH_EMAIL_VERIFICATION_TOKEN_INVALID: {
        eyebrow: '잘못된 링크',
        title: '인증 링크를 확인해 주세요',
        description: '링크가 올바르지 않거나 일부가 누락되었습니다. 인증 메일의 링크를 다시 확인해 주세요.',
    },
    AUTH_EMAIL_VERIFICATION_TOKEN_EXPIRED: {
        eyebrow: '링크 만료',
        title: '인증 유효 시간이 지났어요',
        description: '보안을 위해 인증 링크는 일정 시간이 지나면 만료됩니다. 새로운 인증 메일을 요청해 주세요.',
    },
    AUTH_EMAIL_VERIFICATION_TOKEN_UNAVAILABLE: {
        eyebrow: '사용할 수 없는 링크',
        title: '이미 처리된 인증 링크예요',
        description: '이미 인증을 마쳤거나 더 이상 사용할 수 없는 링크입니다. 인증을 완료했다면 로그인해 주세요.',
    },
};

export function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token')?.trim() ?? '';
    const requestedTokenRef = useRef<string | null>(null);
    const mutation = useMutation({ mutationFn: verifyEmail });

    useEffect(() => {
        if (!token || requestedTokenRef.current === token) {
            return;
        }

        requestedTokenRef.current = token;
        mutation.mutate(token);
    }, [mutation, token]);

    const retry = () => {
        if (!token || mutation.isPending) {
            return;
        }

        mutation.mutate(token);
    };

    if (!token) {
        return (
            <VerificationLayout>
                <StatusIcon variant="error" />
                <p className="eyebrow">인증 정보 없음</p>
                <h1>인증 링크를 확인해 주세요</h1>
                <p className="description">이메일 인증 토큰이 없습니다. 받은 메일에서 인증 버튼을 다시 눌러 주세요.</p>
            </VerificationLayout>
        );
    }

    if (mutation.isIdle || mutation.isPending) {
        return (
            <VerificationLayout>
                <StatusIcon variant="loading" />
                <p className="eyebrow">잠시만 기다려 주세요</p>
                <h1>이메일을 인증하고 있어요</h1>
                <p className="description">안전하게 인증 정보를 확인하고 있습니다. 이 창을 닫지 말아 주세요.</p>
            </VerificationLayout>
        );
    }

    if (mutation.isSuccess) {
        return (
            <VerificationLayout>
                <StatusIcon variant="success" />
                <p className="eyebrow">인증 완료</p>
                <h1>이메일 인증이 완료됐어요</h1>
                <p className="description">이제 Jaubi Chat의 모든 기능을 사용할 수 있습니다. 앱으로 돌아가 로그인해 주세요.</p>
            </VerificationLayout>
        );
    }

    const error = mutation.error;
    const content =
        error instanceof ApiError
            ? errorContentByCode[error.code]
            : undefined;

    return (
        <VerificationLayout>
            <StatusIcon variant="error" />
            <p className="eyebrow">{content?.eyebrow ?? '인증 실패'}</p>
            <h1>{content?.title ?? '인증을 완료하지 못했어요'}</h1>
            <p className="description">
                {content?.description ?? '일시적인 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.'}
            </p>
            {!content && (
                <button className="primary-action" type="button" onClick={retry}>
                    다시 시도하기
                </button>
            )}
        </VerificationLayout>
    );
}

function VerificationLayout({ children }: { children: React.ReactNode }) {
    return (
        <main className="page-shell">
            <div className="ambient ambient-one" />
            <div className="ambient ambient-two" />
            <section className="verification-card">
                <div className="brand" aria-label="Jaubi Chat">
                    <span className="brand-mark">J</span>
                    <span>Jaubi Chat</span>
                </div>
                <div className="status-content">{children}</div>
                <p className="support-copy">문제가 계속되면 앱에서 인증 메일을 다시 요청해 주세요.</p>
            </section>
        </main>
    );
}

function StatusIcon({ variant }: { variant: 'loading' | 'success' | 'error' }) {
    if (variant === 'loading') {
        return (
            <div className="status-icon status-icon-loading" role="status" aria-label="인증 처리 중">
                <span />
            </div>
        );
    }

    return (
        <div className={`status-icon status-icon-${variant}`} aria-hidden="true">
            {variant === 'success' ? '✓' : '!'}
        </div>
    );
}
