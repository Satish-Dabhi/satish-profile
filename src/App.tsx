import { BrowserRouter, Route, Routes } from "react-router-dom";

import SatishOS from "./os/SatishOS";

const App = () => (
  <BrowserRouter basename="/satish-profile">
    <Routes>
      {/* SatishOS reads the address itself: /, /projects, /blog and /blog/:title */}
      <Route path="*" element={<SatishOS />} />
    </Routes>
  </BrowserRouter>
);

export default App;
