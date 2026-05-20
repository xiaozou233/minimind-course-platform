import { Routes, Route } from 'react-router'
import HomeV21 from './pages/HomeV21'
import Login from './pages/Login'
import Admin from './pages/Admin'
import NotFound from './pages/NotFound'

export default function AppV2() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<HomeV21 />} />
      <Route path="/course" element={<HomeV21 />} />
      <Route path="/dataset" element={<HomeV21 />} />
      <Route path="/evaluation" element={<HomeV21 />} />
      <Route path="/deploy" element={<HomeV21 />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
