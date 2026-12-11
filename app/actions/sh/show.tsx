import type { Handle } from "remix/component";

export function ShowPage(handle: Handle<{ season: string }>) {
  return () => {
    let { season } = handle.props;
    return (
      <>
        <p>This is show page.</p>
        <p>{season}</p>
      </>
    );
  }
}