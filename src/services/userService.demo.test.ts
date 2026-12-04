import { userService } from './userService';

describe('restoreDemoUser', () => {
  beforeEach(() => localStorage.clear());

  it('restaura una cuenta demo eliminada', () => {
    const users = userService.getAllUsers().filter((user) => user.id !== '1');
    localStorage.setItem('users', JSON.stringify(users));

    const restored = userService.restoreDemoUser('DOCENTE1@plataforma.com ');

    expect(restored?.email).toBe('docente1@plataforma.com');
    expect(restored?.role).toBe('instructor');
    expect(userService.getUserByEmail('docente1@plataforma.com')?.role).toBe('instructor');
  });

  it('recupera el rol canónico si fue cambiado', () => {
    const users = userService.getAllUsers().map((user) =>
      user.id === '1' ? { ...user, role: 'student' as const } : user,
    );
    localStorage.setItem('users', JSON.stringify(users));

    const restored = userService.restoreDemoUser('docente1@plataforma.com');

    expect(restored?.role).toBe('instructor');
  });
});
