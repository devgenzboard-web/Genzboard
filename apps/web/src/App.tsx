import { Navigate, Route, Routes } from 'react-router-dom'
import { ProjectLayout } from './layouts/ProjectLayout'
import { ChannelSettingsLayout } from './layouts/ChannelSettingsLayout'
import { ChannelListPage } from './pages/ChannelListPage'
import { ChannelHomePage } from './pages/ChannelHomePage'
import { ChannelInfoPage } from './pages/ChannelInfoPage'
import { ChannelCharactersPage } from './pages/ChannelCharactersPage'
import { ChannelWorldPage } from './pages/ChannelWorldPage'
import { ProjectListPage } from './pages/ProjectListPage'
import { BriefPage } from './pages/BriefPage'
import { CharactersPage } from './pages/CharactersPage'
import { WorldAssetsPage } from './pages/WorldAssetsPage'
import { BoardPage } from './pages/BoardPage'
import { ScriptPage } from './pages/ScriptPage'

export const App = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/channels" replace />} />

    <Route path="/channels" element={<ChannelListPage />} />
    <Route path="/channels/:cid" element={<ChannelHomePage />} />

    {/* Channel Settings */}
    <Route path="/channels/:cid/settings" element={<ChannelSettingsLayout />}>
      <Route index element={<Navigate to="info" replace />} />
      <Route path="info" element={<ChannelInfoPage />} />
      <Route path="chars" element={<ChannelCharactersPage />} />
      <Route path="world" element={<ChannelWorldPage />} />
    </Route>

    <Route path="/channels/:cid/short" element={<ProjectListPage />} />
    <Route path="/channels/:cid/long" element={<ProjectListPage />} />

    <Route path="/channels/:cid/short/:pid" element={<ProjectLayout />}>
      <Route index element={<Navigate to="board" replace />} />
      <Route path="brief" element={<BriefPage />} />
      <Route path="chars" element={<CharactersPage />} />
      <Route path="world" element={<WorldAssetsPage />} />
      <Route path="board" element={<BoardPage />} />
      <Route path="script" element={<ScriptPage />} />
    </Route>

    <Route path="/channels/:cid/long/:pid" element={<ProjectLayout />}>
      <Route index element={<Navigate to="board" replace />} />
      <Route path="brief" element={<BriefPage />} />
      <Route path="chars" element={<CharactersPage />} />
      <Route path="world" element={<WorldAssetsPage />} />
      <Route path="board" element={<BoardPage />} />
      <Route path="script" element={<ScriptPage />} />
    </Route>

    <Route path="/projects" element={<Navigate to="/channels" replace />} />
    <Route path="/projects/:id/*" element={<Navigate to="/channels" replace />} />

    <Route path="*" element={<Navigate to="/channels" replace />} />
  </Routes>
)
