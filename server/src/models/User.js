import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false means the password is never loaded unless we ask for it.
    // People who sign up with Google have no password, so it is only required without a googleId.
    password: {
      type: String,
      select: false,
      required() {
        return !this.googleId;
      },
    },
    // Google's id for this person. sparse: the unique rule only applies to users who have one.
    googleId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

// Hash the password before saving, so the real password is never stored.
userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

userSchema.methods.checkPassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Never send the password hash back to the browser.
userSchema.set('toJSON', {
  transform: (_doc, user) => {
    delete user.password;
    delete user.__v;
    return user;
  },
});

export const User = mongoose.model('User', userSchema);
