import jwt from "jsonwebtoken";

export const sendToken = (user, statusCode, message, res) => {
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
      temple_id: user.temple_id,
      parent_incharge_id: user.parent_incharge_id,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  res
    .status(statusCode)
    .cookie("token", token, {
      httpOnly: true,
      secure: false,         // true only in https
      sameSite: "lax",       // important for localhost
      path: "/",             // important
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    })
    .json({
      success: true,
      message,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        temple_id: user.temple_id,
        parent_incharge_id: user.parent_incharge_id,
      },
    });
};
