import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type {
  ChangePasswordBody,
  CreateUserBody,
  UpdateProfileBody,
  UpdateUserBody,
} from "../../types/requests.ts";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";

const usersRouter = new Hono<AppEnv>();

// 用户列表
usersRouter.get("/", authMiddleware, adminMiddleware, async c => {
  const users = store.getUsers();
  return c.json({ success: true, data: users });
});

// 新建用户
usersRouter.post("/", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<CreateUserBody>();
  const { username: newUsername, password, role } = body;
  const operator = c.get("username");

  if (!newUsername || !password) {
    return c.json({ success: false, error: "用户名和密码不能为空" }, 400);
  }

  const result = await store.addUser({ username: newUsername, password, role }, operator);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 修改指定用户（用户名 / 密码 / 角色）
usersRouter.put("/:username", authMiddleware, adminMiddleware, async c => {
  const targetUsername = c.req.param("username");
  const body = await c.req.json<UpdateUserBody>();
  const operator = c.get("username");

  const result = await store.updateUser(targetUsername, body, operator);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 修改当前用户资料
usersRouter.put("/profile", authMiddleware, async c => {
  const currentUsername = c.get("username");
  const body = await c.req.json<UpdateProfileBody>();

  const result = await store.updateUser(currentUsername, body, currentUsername);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 删除用户
usersRouter.delete("/:username", authMiddleware, adminMiddleware, async c => {
  const targetUsername = c.req.param("username");
  const operator = c.get("username");

  const result = await store.deleteUser(targetUsername, operator);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 修改当前用户密码（需校验旧密码）
usersRouter.put("/password", authMiddleware, async c => {
  const body = await c.req.json<ChangePasswordBody>();
  const { oldPassword, newPassword } = body;
  const username = c.get("username");

  if (!oldPassword || !newPassword) {
    return c.json({ success: false, error: "旧密码和新密码不能为空" }, 400);
  }

  const user = store.users.get(username);
  if (user.password !== store.hashPassword(oldPassword)) {
    return c.json({ success: false, error: "旧密码错误" }, 400);
  }

  const result = await store.updateUser(username, { password: newPassword }, username);
  return c.json(result);
});

export default usersRouter;

