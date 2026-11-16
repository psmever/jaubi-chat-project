import { Navigate, Route, Routes } from 'react-router-dom';
import { VerifyEmailPage } from '../features/auth/pages/VerifyEmailPage';

export function App() {
    return (
        <Routes>
            <Route path="/auth/email/verify" element={<VerifyEmailPage />} />
            <Route path="*" element={<Navigate to="/auth/email/verify" replace />} />
        </Routes>
    );
}
