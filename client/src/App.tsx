import { Route, Switch } from "wouter";
import { Toaster } from "sonner";
import Home from "./pages/Home";
import Lobby from "./pages/Lobby";
import CreateRoom from "./pages/CreateRoom";
import JoinRoom from "./pages/JoinRoom";
import GameRoom from "./pages/GameRoom";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <div className="min-h-screen islamic-bg islamic-pattern">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "var(--navy-light)",
            border: "1px solid var(--border)",
            color: "var(--cream-light)",
            fontFamily: "Cairo, sans-serif",
            direction: "rtl",
          },
        }}
      />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/lobby" component={Lobby} />
        <Route path="/create" component={CreateRoom} />
        <Route path="/join" component={JoinRoom} />
        <Route path="/room/:code" component={GameRoom} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/profile" component={Profile} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}
