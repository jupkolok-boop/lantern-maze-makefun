# Lantern Maze

An original desktop browser maze game for make.fun's **Make the best maze game** bounty.

Explore a procedurally generated maze by lantern light, fill the map as you go, and reach the glowing **OUT** before the timer ends.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080

Controls: WASD / arrow keys to move, Space or click to start, M for the map, Esc to pause. Mouse-drag also steers.

## Screenshots

`screenshots/` holds three authentic browser renders (`?shot=start|play|end&seed=7`).

## Run the hand-in program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT
